using System;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Security.Cryptography;
using System.Text;
using Heraklios.Host.Dto;
using Newtonsoft.Json.Linq;

namespace Heraklios.Host
{
  /// <summary>
  /// The parity gate's C# half (§85, B13, B14): replays each case through the
  /// worker, hashes the UTF-8 bytes of the payload with SHA-256 and compares it
  /// with the Node reference. One piece of code serves the .NET console and the
  /// Unity player, so their output lines are the same lines (AC7, AC8).
  /// </summary>
  public static class ParityRunner
  {
    public static string Sha256Hex(string text)
    {
      using (SHA256 sha = SHA256.Create())
      {
        byte[] hash = sha.ComputeHash(Encoding.UTF8.GetBytes(text));
        StringBuilder sb = new StringBuilder(hash.Length * 2);
        foreach (byte b in hash) sb.Append(b.ToString("x2", CultureInfo.InvariantCulture));
        return sb.ToString();
      }
    }

    /// <summary>
    /// Runs every case and logs `parity &lt;case&gt;: MATCH|MISMATCH &lt;hash16&gt; &lt;ms&gt;`, then
    /// `PARITY OK` or `PARITY FAILED`. With <c>demoPath</c>, the demo is a case too.
    /// Returns true only when every case matches.
    /// </summary>
    public static bool Run(EngineWorker worker, string referencePath, string demoPath, bool logSteps, Action<string> log)
    {
      JObject reference = JObject.Parse(File.ReadAllText(referencePath));
      bool allMatch = true;
      foreach (JToken c in (JArray)reference["cases"])
      {
        allMatch &= RunCase(worker, c, log);
      }
      if (demoPath != null)
      {
        allMatch &= RunDemo(worker, reference["demo"], demoPath, logSteps, log);
      }
      log(allMatch ? "PARITY OK" : "PARITY FAILED");
      return allMatch;
    }

    private static bool RunCase(EngineWorker worker, JToken c, Action<string> log)
    {
      string name = (string)c["name"];
      Stopwatch watch = Stopwatch.StartNew();
      EngineResult r = worker.Call("parity", (int)c["seed"], (int)c["turnCap"]);
      double ms = watch.Elapsed.TotalMilliseconds;
      if (r.Error != null)
      {
        log("parity " + name + ": MISMATCH (engine error: " + r.Error + ") " + FormatMs(ms));
        return false;
      }
      string payload = (string)r.Value;
      string hash = Sha256Hex(payload);
      return Report(name, hash, (string)c["hash"], ms, payload, (string)c["payload"], log);
    }

    private static bool RunDemo(EngineWorker worker, JToken reference, string demoPath, bool logSteps, Action<string> log)
    {
      Stopwatch watch = Stopwatch.StartNew();
      string finalState = ReplayDemo(worker, DemoScript.Load(demoPath), logSteps, log);
      double ms = watch.Elapsed.TotalMilliseconds;
      if (finalState == null)
      {
        log("parity demo: MISMATCH (the demo did not replay) " + FormatMs(ms));
        return false;
      }
      return Report("demo", Sha256Hex(finalState), (string)reference["hash"], ms, finalState, (string)reference["state"], log);
    }

    /// <summary>
    /// Replays the demo by index: newGame, then for each step the cached listing
    /// is checked and applied, and `legal` is called once per state change (B12).
    /// Returns the final `state()` text, or null after logging why it stopped.
    /// </summary>
    public static string ReplayDemo(EngineWorker worker, DemoScript demo, bool logSteps, Action<string> log)
    {
      int legalBefore = worker.LegalCalls;
      int appliedBefore = worker.AppliedCount;
      EngineResult started = worker.Call("newGame", demo.ConfigJson, demo.Seed);
      if (started.Error != null) { log("demo: newGame failed: " + started.Error); return null; }
      EngineResult listed = worker.Call("legal");
      for (int i = 0; i < demo.Steps.Count; i++)
      {
        DemoStep step = demo.Steps[i];
        if (listed.Error != null) { log("demo: legal failed: " + listed.Error); return null; }
        LegalListing listing = (LegalListing)listed.Value;
        string mismatch = DemoScript.Mismatch(step, listing);
        if (mismatch != null) { log("demo step " + (i + 1) + ": " + mismatch); return null; }
        if (logSteps) log("demo step " + (i + 1) + "/" + demo.Steps.Count + ": " + step.Expect);
        EngineResult applied = worker.Call("applyLegal", listing.ListingId, step.Index);
        if (applied.Error != null) { log("demo step " + (i + 1) + " refused: " + applied.Error); return null; }
        listed = worker.Call("legal");
      }
      EngineResult state = worker.Call("state");
      if (state.Error != null) { log("demo: state failed: " + state.Error); return null; }
      int legalCalls = worker.LegalCalls - legalBefore;
      int applies = worker.AppliedCount - appliedBefore;
      log("demo: legal calls = state changes + 1 (" + legalCalls + " = " + applies + " + 1): " + (legalCalls == applies + 1 ? "OK" : "WRONG"));
      return state.Json;
    }

    /// <summary>One engine-calls line: every call ran on the worker thread, and the main thread made none.</summary>
    public static bool ThreadReport(EngineWorker worker, Action<string> log)
    {
      int total = worker.EngineCalls;
      int off = worker.OffThreadCalls;
      log("all " + total + " engine calls on the worker thread (main thread made " + off + ")");
      return off == 0;
    }

    private static bool Report(string name, string hash, string expected, double ms, string payload, string expectedPayload, Action<string> log)
    {
      bool match = hash == expected;
      log("parity " + name + ": " + (match ? "MATCH" : "MISMATCH") + " " + hash.Substring(0, 16) + " " + FormatMs(ms));
      if (!match)
      {
        log("  got      " + hash);
        log("  expected " + expected);
        log("  " + FirstDifference(payload, expectedPayload));
      }
      return match;
    }

    private static string FormatMs(double ms)
    {
      return ms.ToString("F0", CultureInfo.InvariantCulture) + " ms";
    }

    /// <summary>The first differing trace index, when both texts are payloads with a trace; else the first differing character.</summary>
    private static string FirstDifference(string got, string expected)
    {
      if (expected == null) return "(no reference payload to compare)";
      try
      {
        JArray a = (JArray)JObject.Parse(got)["trace"];
        JArray b = (JArray)JObject.Parse(expected)["trace"];
        if (a != null && b != null)
        {
          int n = Math.Min(a.Count, b.Count);
          for (int i = 0; i < n; i++)
          {
            if ((string)a[i] != (string)b[i]) return "first differing trace index " + i + ": got " + (string)a[i] + ", expected " + (string)b[i];
          }
          if (a.Count != b.Count) return "traces agree for " + n + " actions; lengths differ (" + a.Count + " vs " + b.Count + ")";
          return "traces are identical; stats or final state differ";
        }
      }
      catch (Exception) { }
      int len = Math.Min(got.Length, expected.Length);
      for (int i = 0; i < len; i++)
      {
        if (got[i] != expected[i]) return "first differing character at " + i;
      }
      return "texts differ in length (" + got.Length + " vs " + expected.Length + ")";
    }
  }
}
