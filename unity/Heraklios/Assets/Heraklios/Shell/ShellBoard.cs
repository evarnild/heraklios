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
  /// The shell's one board object (§85, B17; §93). It draws, hit-tests and routes
  /// clicks; it holds no rule (B18). Every engine call goes through the worker
  /// thread (B12): this class posts a request, ignores clicks while one is
  /// pending, drains the results once per frame, and asks for <c>legal</c> once
  /// per state change - never from Update or OnGUI of its own accord. The screens
  /// are in SetupPanel.cs, PlayPanel.cs and SavePanel.cs (partial classes).
  /// </summary>
  public sealed partial class ShellBoard : MonoBehaviour
  {
    private const float DemoStepSeconds = 0.25f;
    private const float QuestionShownSeconds = 2f;

    private enum Mode { Setup, Playing }

    private readonly BoardDrawing drawing = new BoardDrawing();
    private readonly PlayLog log = new PlayLog();
    private readonly CombatGroup group = new CombatGroup();
    private readonly System.Random random = new System.Random();
    private readonly Queue<Action> deferred = new Queue<Action>();
    private readonly Dictionary<int, string> purposes = new Dictionary<int, string>();
    private EngineWorker worker;
    private SaveSlots slots;
    private string engineDir;
    private bool startHandled;
    private int outstanding;
    private string pendingMethod;
    private float pendingSince;
    private string error;
    private string status = "engine starting...";
    private string configJson;
    private Mode mode = Mode.Setup;

    private GameState state;
    private LegalListing listing;
    private Question question;
    private HostStep lastStep;
    private double lastMs;
    private string lastMethod;
    private string selectedUnit;

    // What the next result needs to know (presentation bookkeeping, B6, B12-B15).
    private int pendingSeed;
    private int? pendingRoundLimit;
    private string pendingLoadLabel;
    private bool autosaveWanted;
    private List<string> pendingAttackers;
    private List<string> pendingDefenders;
    private bool gameOverLogged;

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
      slots = new SaveSlots(Application.persistentDataPath);
      log.Add("Saves folder: " + slots.Folder);
      setupSeedText = RandomSeed().ToString();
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
      // Clicks run here, not inside OnGUI: a change that adds or removes controls mid-pass breaks IMGUI's layout.
      while (deferred.Count > 0) deferred.Dequeue()();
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

    /// <summary>Runs <paramref name="action"/> on the next Update, after this OnGUI pass.</summary>
    private void Defer(Action action)
    {
      deferred.Enqueue(action);
    }

    private int RandomSeed()
    {
      return random.Next(1, int.MaxValue);
    }

    // ------------------------------------------------------------------ requests

    private int Send(string method, params object[] args)
    {
      return SendFor(null, method, args);
    }

    /// <summary>Posts a request; <paramref name="purpose"/> tells <see cref="Handle"/> why (matched by request id, B14).</summary>
    private int SendFor(string purpose, string method, params object[] args)
    {
      outstanding++;
      pendingMethod = method;
      pendingSince = Time.realtimeSinceStartup;
      int id = worker.Post(method, args);
      if (purpose != null) purposes[id] = purpose;
      return id;
    }

    private void Handle(EngineResult result)
    {
      lastMs = result.Ms;
      lastMethod = result.Method;
      string purpose;
      if (purposes.TryGetValue(result.Id, out purpose)) purposes.Remove(result.Id);
      if (result.Error != null)
      {
        HandleError(result, purpose);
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
        case "setupConfig":
          StartConfigured(result.Json);
          break;
        case "newGame":
        case "load":
          GameStarted(result.Method);
          break;
        case "applyLegal":
        case "applyLandAttack":
          StepApplied(((ReplyJson)result.Value).Step);
          break;
        case "state":
          GotState((GameState)result.Value);
          break;
        case "legal":
          listing = (LegalListing)result.Value;
          break;
        case "attackTargets":
          group.SetEligible(((AttackTargetsJson)result.Value).DefenderIds);
          break;
        case "save":
          Saved(purpose, (string)result.Value);
          break;
        case "describeSave":
          Described(purpose, (SaveSummaryJson)result.Value, null);
          break;
      }
    }

    private void HandleError(EngineResult result, string purpose)
    {
      switch (result.Method)
      {
        case "applyLandAttack":
          // A refused group changed nothing and rolled nothing: keep the group and the listing (B6).
          log.Refusal(result.Json, state);
          break;
        case "describeSave":
          Described(purpose, null, result.Error);
          break;
        case "save":
          log.Add((purpose == "autosave" ? "Autosave" : "Save") + " refused: " + result.Error);
          break;
        default:
          error = result.Error;
          log.Add("Error (" + result.Method + "): " + result.Error);
          demoRunning = false;
          break;
      }
    }

    /// <summary>The engine answered <c>setupConfig</c>: write the panel's names and options onto it, then start (B1, B2).</summary>
    private void StartConfigured(string engineConfigJson)
    {
      string edited;
      try
      {
        edited = ConfigEdit.Apply(engineConfigJson, SetupNames(), CombatModeValue(), setupRandomOrder, setupSwaps, pendingRoundLimit);
      }
      catch (Newtonsoft.Json.JsonException e)
      {
        error = "cannot edit the engine's config: " + e.Message;
        return;
      }
      SendFor("start", "newGame", edited, pendingSeed);
    }

    private void GameStarted(string method)
    {
      mode = Mode.Playing;
      selectedUnit = null;
      group.Clear();
      question = null;
      lastStep = null;
      error = null;
      gameOverLogged = false;
      autosaveWanted = method == "newGame" && !demoRunning;
      if (method == "newGame") log.Add("New game started (seed " + pendingSeed + ").");
      else log.Add("Loaded " + pendingLoadLabel + " (new seed " + pendingSeed + ").");
      Send("state");
      Send("legal");
    }

    private void StepApplied(HostStep step)
    {
      lastStep = step;
      question = step == null ? null : step.Question;
      log.Step(step, state, null, pendingAttackers, pendingDefenders);
      if (question != null) log.QuestionOpened(question, state);
      autosaveWanted = step != null && step.Result is HostStepResult_endPhase;
      pendingAttackers = null;
      pendingDefenders = null;
      selectedUnit = null;
      group.Clear();
      listing = null;
      Send("state");
      Send("legal");
    }

    private void GotState(GameState value)
    {
      state = value;
      if (state.GameOver && !gameOverLogged)
      {
        gameOverLogged = true;
        log.Add("GAME OVER: " + PlayLog.GameOverText(state));
      }
      if (!autosaveWanted) return;
      autosaveWanted = false;
      // B15: at the start of each player's movement phase; skipped, with a line, while a question is open.
      if (state.Phase != "movement" || state.GameOver || demoRunning) return;
      if (question != null) log.Add("Autosave skipped: a question is open.");
      else SendFor("autosave", "save");
    }

    private void ClearGame()
    {
      state = null;
      listing = null;
      question = null;
      lastStep = null;
      selectedUnit = null;
      error = null;
      group.Clear();
    }

    /// <summary>Applies the action at <paramref name="index"/> of the cached listing, by index only (B9).</summary>
    private void Apply(int index)
    {
      if (Busy || listing == null || index < 0 || index >= listing.Actions.Count) return;
      string answer = question == null ? null : PlayLog.AnswerText(listing.Actions[index], state);
      if (answer != null) log.Add(PlayLog.PlayerName(state, QuestionPlayer()) + " answers: " + answer);
      int listingId = listing.ListingId;
      listing = null;
      selectedUnit = null;
      group.Clear();
      Send("applyLegal", listingId, index);
    }

    /// <summary>The seat the open question is addressed to (may not be the active player), or -1.</summary>
    private int QuestionPlayer()
    {
      string text;
      int player;
      return question != null && PlayLog.Describe(question, state, out text, out player) ? player : -1;
    }

    /// <summary>Posts the chosen group as a land attack; the engine checks it first and refuses a bad one as data (B6).</summary>
    private void AttackWithGroup()
    {
      if (Busy || group.Attackers.Count == 0 || group.Defenders.Count == 0) return;
      pendingAttackers = new List<string>(group.Attackers);
      pendingDefenders = new List<string>(group.Defenders);
      Send("applyLandAttack", JsonHelper.StringArray(pendingAttackers), JsonHelper.StringArray(pendingDefenders));
    }

    /// <summary>After the attackers change: ask the engine whom they may take on (none with no attackers).</summary>
    private void RefreshTargets()
    {
      if (group.Attackers.Count == 0) return;
      Send("attackTargets", JsonHelper.StringArray(group.Attackers));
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
      pendingSeed = demo.Seed;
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
