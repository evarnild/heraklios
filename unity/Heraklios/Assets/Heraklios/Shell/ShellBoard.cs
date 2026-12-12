using System;
using System.Collections.Generic;
using System.IO;
using System.Threading;
using Heraklios.Host;
using Heraklios.Host.Dto;
using UnityEngine;

namespace Heraklios.Shell
{
  /// <summary>
  /// The shell's one board object (§85, B17). It draws, hit-tests and routes
  /// clicks; it holds no rule (B18). Every engine call goes through the worker
  /// thread (B12): this class posts a request, ignores clicks while one is
  /// pending, drains the results once per frame, and asks for <c>legal</c> once
  /// per state change - never from Update or OnGUI of its own accord.
  /// </summary>
  public sealed partial class ShellBoard : MonoBehaviour
  {
    private const float DemoStepSeconds = 0.25f;
    private const float QuestionShownSeconds = 2f;

    private readonly BoardDrawing drawing = new BoardDrawing();
    private EngineWorker worker;
    private string engineDir;
    private bool startHandled;
    private int outstanding;
    private string pendingMethod;
    private float pendingSince;
    private string error;
    private string status = "engine starting...";
    private string configJson;
    private int gameSeed = 1;

    private GameState state;
    private LegalListing listing;
    private Question question;
    private HostStep lastStep;
    private double lastMs;
    private string lastMethod;
    private string selectedUnit;

    private DemoScript demo;
    private int demoIndex;
    private bool demoRunning;
    private bool fast;
    private float demoNextAt;
    private float questionShownAt = -1f;
    private string demoNote = "";

    private string parityLog = "";
    private readonly object parityLock = new object();
    private volatile int batchExit = int.MinValue;

    /// <summary>True while any request is posted and not yet handled; clicks and buttons do nothing then (B12).</summary>
    private bool Busy { get { return outstanding > 0; } }

    private void Start()
    {
      Application.runInBackground = true;
      Application.SetStackTraceLogType(LogType.Log, StackTraceLogType.None);
      engineDir = Path.Combine(Application.streamingAssetsPath, "engine");
      string reference = CommandLineValue("-parity");
      if (reference != null)
      {
        StartBatchRun(reference, HasCommandLineFlag("-demo"));
        return;
      }
      worker = new EngineWorker(Path.Combine(engineDir, "engine.bundle.js"));
      worker.Start();
    }

    private void Update()
    {
      if (batchExit != int.MinValue)
      {
        Application.Quit(batchExit);
        return;
      }
      if (worker == null) return;
      if (!startHandled) HandleStartup();
      EngineResult result;
      while (worker.TryDequeue(out result))
      {
        outstanding--;
        Handle(result);
      }
      TickDemo();
    }

    private void OnDestroy()
    {
      if (worker != null) worker.Dispose();
    }

    private void HandleStartup()
    {
      if (worker.StartupError != null)
      {
        startHandled = true;
        error = worker.StartupError;
        status = "engine refused to start";
      }
      else if (worker.Ready)
      {
        startHandled = true;
        status = "engine ready";
        Send("board");
      }
    }

    // ------------------------------------------------------------------ requests

    private void Send(string method, params object[] args)
    {
      outstanding++;
      pendingMethod = method;
      pendingSince = Time.realtimeSinceStartup;
      worker.Post(method, args);
    }

    private void Handle(EngineResult result)
    {
      lastMs = result.Ms;
      lastMethod = result.Method;
      if (result.Error != null)
      {
        error = result.Error;
        demoRunning = false;
        return;
      }
      switch (result.Method)
      {
        case "board":
          drawing.SetBoard((BoardJson)result.Value);
          Send("defaultConfig");
          break;
        case "defaultConfig":
          configJson = result.Json;
          break;
        case "newGame":
        case "load":
          Send("state");
          Send("legal");
          break;
        case "applyLegal":
          lastStep = ((ReplyJson)result.Value).Step;
          question = lastStep == null ? null : lastStep.Question;
          Send("state");
          Send("legal");
          break;
        case "state":
          state = (GameState)result.Value;
          break;
        case "legal":
          listing = (LegalListing)result.Value;
          break;
      }
    }

    private void NewGame()
    {
      if (Busy || configJson == null) return;
      demoRunning = false;
      ClearGame();
      gameSeed++;
      Send("newGame", configJson, gameSeed);
    }

    private void ClearGame()
    {
      state = null;
      listing = null;
      question = null;
      lastStep = null;
      selectedUnit = null;
      error = null;
    }

    /// <summary>Applies the action at <paramref name="index"/> of the cached listing, by index only (B9).</summary>
    private void Apply(int index)
    {
      if (Busy || listing == null || index < 0 || index >= listing.Actions.Count) return;
      int listingId = listing.ListingId;
      listing = null;
      selectedUnit = null;
      Send("applyLegal", listingId, index);
    }

    private int IndexOfKind(string kind)
    {
      if (listing == null) return -1;
      for (int i = 0; i < listing.Actions.Count; i++)
      {
        if (listing.Actions[i].Kind == kind) return i;
      }
      return -1;
    }

    // ------------------------------------------------------------------ demo

    private void StartDemo()
    {
      if (Busy || configJson == null) return;
      try
      {
        demo = DemoScript.Load(Path.Combine(engineDir, "demo.json"));
      }
      catch (Exception e)
      {
        error = "cannot read demo.json: " + e.Message;
        return;
      }
      ClearGame();
      demoIndex = 0;
      demoRunning = true;
      demoNote = "demo: starting";
      questionShownAt = -1f;
      Send("newGame", demo.ConfigJson, demo.Seed);
    }

    private void TickDemo()
    {
      if (!demoRunning || Busy || listing == null || state == null) return;
      if (demoIndex >= demo.Steps.Count)
      {
        demoRunning = false;
        demoNote = "demo finished after " + demo.Steps.Count + " steps";
        return;
      }
      DemoStep step = demo.Steps[demoIndex];
      string mismatch = DemoScript.Mismatch(step, listing);
      if (mismatch != null)
      {
        error = mismatch;
        demoRunning = false;
        return;
      }
      float now = Time.realtimeSinceStartup;
      if (question != null && question.Kind == "retreat")
      {
        if (questionShownAt < 0f) questionShownAt = now;
        demoNote = "demo: retreat question open, answering in " + Mathf.Max(0f, QuestionShownSeconds - (now - questionShownAt)).ToString("F1") + " s";
        if (now - questionShownAt < QuestionShownSeconds) return;
      }
      if (now < demoNextAt) return;
      demoNote = "demo step " + (demoIndex + 1) + "/" + demo.Steps.Count + ": " + step.Expect;
      questionShownAt = -1f;
      demoNextAt = now + (fast ? 0f : DemoStepSeconds);
      demoIndex++;
      Apply(step.Index);
    }

    // ------------------------------------------------------------------ parity and batch

    private void RunParityButton()
    {
      string reference = Path.Combine(Application.streamingAssetsPath, "parity/reference.json");
      if (!File.Exists(reference))
      {
        SetParityLog("no reference: run `npm run unity:parity` first (it writes " + reference + ")");
        return;
      }
      SetParityLog("running parity on a second engine...");
      string bundle = Path.Combine(engineDir, "engine.bundle.js");
      string demoPath = Path.Combine(engineDir, "demo.json");
      Thread t = new Thread(() => RunParity(bundle, reference, demoPath, false)) { IsBackground = true, Name = "Heraklios parity" };
      t.Start();
    }

    private void SetParityLog(string line)
    {
      lock (parityLock) { parityLog = line; }
    }

    private void AppendParityLog(string line)
    {
      lock (parityLock) { parityLog = (parityLog.StartsWith("running", StringComparison.Ordinal) ? "" : parityLog + "\n") + line; }
    }

    /// <summary>Runs every parity case on its own engine, off the main thread; returns the exit code.</summary>
    private int RunParity(string bundle, string reference, string demoPath, bool logSteps)
    {
      using (EngineWorker own = new EngineWorker(bundle))
      {
        own.Start();
        string refusal = own.WaitUntilStarted();
        if (refusal != null)
        {
          Log("REFUSED: " + refusal);
          return 3;
        }
        Log("engine ready: commit " + own.Stamp.EngineCommit + (own.Stamp.Dirty ? " (dirty)" : "") + ", protocol " + own.Stamp.ProtocolHash.Substring(0, 12));
        bool ok = ParityRunner.Run(own, reference, demoPath, logSteps, Log);
        ok &= ParityRunner.ThreadReport(own, Log);
        return ok ? 0 : 1;
      }
    }

    private void Log(string line)
    {
      Debug.Log(line);
      AppendParityLog(line);
    }

    /// <summary>The batch entry (B14): `-batchmode -nographics -parity &lt;reference&gt; -demo`; quits with the verdict.</summary>
    private void StartBatchRun(string reference, bool withDemo)
    {
      string bundle = Path.Combine(engineDir, "engine.bundle.js");
      string demoPath = withDemo ? Path.Combine(engineDir, "demo.json") : null;
      Thread t = new Thread(() =>
      {
        int code;
        try { code = RunParity(bundle, reference, demoPath, true); }
        catch (Exception e) { Debug.Log("PARITY FAILED: " + e.Message); code = 1; }
        batchExit = code;
      }) { IsBackground = true, Name = "Heraklios batch parity" };
      t.Start();
    }

    private static string CommandLineValue(string name)
    {
      string[] args = Environment.GetCommandLineArgs();
      for (int i = 0; i < args.Length - 1; i++)
      {
        if (args[i] == name) return args[i + 1];
      }
      return null;
    }

    private static bool HasCommandLineFlag(string name)
    {
      return Array.IndexOf(Environment.GetCommandLineArgs(), name) >= 0;
    }
  }
}
