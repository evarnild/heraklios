using System;
using System.Collections.Concurrent;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Threading;
using Heraklios.Host.Dto;
using Microsoft.ClearScript;
using Microsoft.ClearScript.V8;
using Newtonsoft.Json.Linq;

namespace Heraklios.Host
{
  /// <summary>One request to the engine: a facade method and its arguments (strings and numbers only).</summary>
  public sealed class EngineRequest
  {
    public int Id;
    public string Method;
    public object[] Args;
  }

  /// <summary>
  /// What came back. <c>Value</c> is the parsed DTO (built on the worker thread);
  /// <c>Json</c> is the raw text; <c>Error</c> is set for an engine error, a
  /// refused call or a failed start, and the game is then as the engine left it.
  /// </summary>
  public sealed class EngineResult
  {
    public int Id;
    public string Method;
    public string Json;
    public object Value;
    public string Error;
    public double Ms;
    public int ThreadId;
  }

  /// <summary>
  /// The engine's one thread (§85, B12). It owns all of V8: it creates the
  /// <c>V8ScriptEngine</c>, loads the bundle, checks the stamp, and is the only
  /// thread that ever calls into it. This is the only class that names the engine
  /// type. The main thread posts requests and drains results once per frame; it
  /// never waits (except in a batch run, through <see cref="Call"/>).
  /// </summary>
  public sealed class EngineWorker : IDisposable
  {
    private readonly string bundlePath;
    private readonly BlockingCollection<EngineRequest> requests = new BlockingCollection<EngineRequest>();
    private readonly ConcurrentQueue<EngineResult> results = new ConcurrentQueue<EngineResult>();
    private readonly Thread thread;
    private readonly ManualResetEventSlim resultSignal = new ManualResetEventSlim(false);
    private int nextId;
    private int pending;
    private int calls;
    private int offThreadCalls;
    private int legalCalls;
    private int applied;
    private int gamesStarted;
    private volatile bool ready;
    private volatile string startupError;
    private int workerThreadId;

    private V8ScriptEngine engine;
    private ScriptObject facade;

    public EngineWorker(string bundlePath)
    {
      this.bundlePath = bundlePath;
      thread = new Thread(Run) { Name = "Heraklios engine", IsBackground = true };
    }

    public bool Ready { get { return ready; } }
    public string StartupError { get { return startupError; } }
    public StampJson Stamp { get; private set; }

    /// <summary>True while any request is posted and not yet answered; the shell ignores clicks then.</summary>
    public bool Busy { get { return Volatile.Read(ref pending) > 0; } }

    public int WorkerThreadId { get { return Volatile.Read(ref workerThreadId); } }
    public int EngineCalls { get { return Volatile.Read(ref calls); } }
    public int OffThreadCalls { get { return Volatile.Read(ref offThreadCalls); } }
    public int LegalCalls { get { return Volatile.Read(ref legalCalls); } }
    public int AppliedCount { get { return Volatile.Read(ref applied); } }
    public int GamesStarted { get { return Volatile.Read(ref gamesStarted); } }

    public void Start() { thread.Start(); }

    /// <summary>Posts a request and returns its id. Results come back through <see cref="TryDequeue"/>.</summary>
    public int Post(string method, params object[] args)
    {
      int id = Interlocked.Increment(ref nextId);
      Interlocked.Increment(ref pending);
      requests.Add(new EngineRequest { Id = id, Method = method, Args = args });
      return id;
    }

    public bool TryDequeue(out EngineResult result) { return results.TryDequeue(out result); }

    /// <summary>Posts and waits. For batch runs and the console host only; the scene never calls it.</summary>
    public EngineResult Call(string method, params object[] args)
    {
      int id = Post(method, args);
      while (true)
      {
        EngineResult r;
        if (TryDequeue(out r))
        {
          if (r.Id == id) return r;
          continue;
        }
        // Enqueue happens before Set, so a Set that is reset here is always followed by a dequeue.
        resultSignal.Wait(50);
        resultSignal.Reset();
      }
    }

    /// <summary>Waits for the startup result (the stamp, or why the engine refused to start).</summary>
    public string WaitUntilStarted()
    {
      while (!ready && startupError == null) Thread.Sleep(5);
      return startupError;
    }

    public void Dispose()
    {
      requests.CompleteAdding();
      if (thread.IsAlive) thread.Join(5000);
    }

    // ----------------------------------------------------------------- worker

    private void Run()
    {
      Volatile.Write(ref workerThreadId, Thread.CurrentThread.ManagedThreadId);
      try
      {
        engine = new V8ScriptEngine();
        engine.Execute(File.ReadAllText(bundlePath));
        facade = (ScriptObject)engine.Evaluate("H");
        Stamp = (StampJson)Parse("stamp", (string)Invoke("stamp"));
        string refusal = StampCheck.ProtocolRefusal(Stamp.ProtocolHash, HostProtocol.ProtocolHash);
        if (refusal != null) startupError = refusal;
        else ready = true;
      }
      catch (Exception e)
      {
        startupError = "engine failed to start: " + e.Message;
      }
      Loop();
      if (engine != null) engine.Dispose();
    }

    private void Loop()
    {
      foreach (EngineRequest request in requests.GetConsumingEnumerable())
      {
        Stopwatch watch = Stopwatch.StartNew();
        EngineResult result = new EngineResult { Id = request.Id, Method = request.Method, ThreadId = Thread.CurrentThread.ManagedThreadId };
        try
        {
          if (startupError != null) throw new InvalidOperationException("engine not ready: " + startupError);
          string json = request.Method == "parity" ? RunParity(request.Args) : (string)Invoke(request.Method, request.Args);
          result.Json = json;
          Fill(result, json);
        }
        catch (Exception e)
        {
          result.Error = e.Message;
        }
        result.Ms = watch.Elapsed.TotalMilliseconds;
        results.Enqueue(result);
        resultSignal.Set();
        Interlocked.Decrement(ref pending);
      }
    }

    /// <summary>The only place V8 is touched after startup, and the guard that proves it is the worker.</summary>
    private object Invoke(string method, params object[] args)
    {
      if (Thread.CurrentThread.ManagedThreadId != WorkerThreadId)
      {
        Interlocked.Increment(ref offThreadCalls);
        throw new InvalidOperationException("engine call '" + method + "' from a thread that is not the worker");
      }
      Interlocked.Increment(ref calls);
      if (method == "legal") Interlocked.Increment(ref legalCalls);
      return facade.InvokeMethod(method, args);
    }

    /// <summary>
    /// <c>parity</c> returns a Promise. V8 settles it as the call unwinds, so run
    /// the call, then pump with an empty script until its callback has stored the
    /// text. Awaited here, on the worker (B12).
    /// </summary>
    private string RunParity(object[] args)
    {
      int seed = Convert.ToInt32(args[0], CultureInfo.InvariantCulture);
      int turnCap = Convert.ToInt32(args[1], CultureInfo.InvariantCulture);
      if (Thread.CurrentThread.ManagedThreadId != WorkerThreadId) throw new InvalidOperationException("parity from a thread that is not the worker");
      Interlocked.Increment(ref calls);
      engine.Execute("globalThis.__parityOut = undefined; H.parity(" + seed.ToString(CultureInfo.InvariantCulture) + ", " + turnCap.ToString(CultureInfo.InvariantCulture) +
        ").then(function (s) { globalThis.__parityOut = s; }, function (e) { globalThis.__parityOut = 'ERROR: ' + e; });");
      for (int i = 0; i < 100000; i++)
      {
        string text = engine.Evaluate("globalThis.__parityOut") as string;
        if (text != null)
        {
          if (text.StartsWith("ERROR: ", StringComparison.Ordinal)) throw new InvalidOperationException(text);
          return text;
        }
        engine.Execute("undefined");
      }
      throw new TimeoutException("parity did not settle");
    }

    private void Fill(EngineResult result, string json)
    {
      if (result.Method == "parity") { result.Value = json; return; }
      // `save` too goes through ErrorOf: with a question open it returns { ok: false }, which must never be written to a slot (§93).
      string error = ErrorOf(json);
      if (error != null) { result.Error = error; return; }
      result.Value = Parse(result.Method, json);
      if (result.Method == "newGame" || result.Method == "load")
      {
        Interlocked.Increment(ref gamesStarted);
      }
      else if (result.Method == "applyLegal" || result.Method == "applyLandAttack")
      {
        Interlocked.Increment(ref applied);
      }
    }

    /// <summary>`{ ok: false, error }` anywhere is an error result; nothing else carries an `ok` boolean at its root.</summary>
    private static string ErrorOf(string json)
    {
      JToken token = JToken.Parse(json);
      JObject obj = token as JObject;
      if (obj == null) return null;
      JToken ok = obj["ok"];
      if (ok == null || ok.Type != JTokenType.Boolean || (bool)ok) return null;
      JToken message = obj["error"] == null ? null : obj["error"]["message"];
      return message == null ? "engine reported an error" : (string)message;
    }

    private static object Parse(string method, string json)
    {
      switch (method)
      {
        case "legal": return JsonHelper.Read<LegalListing>(json);
        case "state": return JsonHelper.Read<GameState>(json);
        case "question": return JsonHelper.Read<Question>(json);
        case "board": return JsonHelper.Read<BoardJson>(json);
        case "stamp": return JsonHelper.Read<StampJson>(json);
        case "defaultConfig": return JsonHelper.Read<HostConfig>(json);
        case "setupConfig": return JsonHelper.Read<HostConfig>(json);
        case "attackTargets": return JsonHelper.Read<AttackTargetsJson>(json);
        case "describeSave": return JsonHelper.Read<SaveSummaryJson>(json);
        case "newGame":
        case "load":
        case "applyLegal":
        case "applyLandAttack": return JsonHelper.Read<ReplyJson>(json);
        default: return json;
      }
    }
  }
}
