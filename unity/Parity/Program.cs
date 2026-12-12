using System;
using System.IO;
using Heraklios.Host;

namespace Heraklios.Parity
{
  /// <summary>
  /// The parity console (§85, B13): `Parity.exe &lt;engineDir&gt; &lt;reference.json&gt; [--demo] [--steps]`.
  /// Exit 0 only when every case matches. A missing file, a refused bundle and a
  /// mismatch are each a non-zero exit with a message, never a silent pass.
  /// </summary>
  public static class Program
  {
    public static int Main(string[] args)
    {
      if (args.Length < 2)
      {
        Console.Error.WriteLine("usage: Parity <engineDir> <reference.json> [--demo] [--steps]");
        return 2;
      }
      string engineDir = args[0];
      string reference = args[1];
      bool demo = Array.IndexOf(args, "--demo") >= 0;
      bool steps = Array.IndexOf(args, "--steps") >= 0;
      string bundle = Path.Combine(engineDir, "engine.bundle.js");
      foreach (string file in new[] { bundle, reference })
      {
        if (!File.Exists(file)) { Console.Error.WriteLine("PARITY FAILED: missing " + file); return 2; }
      }
      using (EngineWorker worker = new EngineWorker(bundle))
      {
        worker.Start();
        string refusal = worker.WaitUntilStarted();
        if (refusal != null) { Console.Error.WriteLine("REFUSED: " + refusal); return 3; }
        Console.WriteLine("engine ready: commit " + worker.Stamp.EngineCommit + (worker.Stamp.Dirty ? " (dirty)" : "") + ", protocol " + worker.Stamp.ProtocolHash.Substring(0, 12));
        bool ok = ParityRunner.Run(worker, reference, demo ? Path.Combine(engineDir, "demo.json") : null, steps, Console.WriteLine);
        ok &= ParityRunner.ThreadReport(worker, Console.WriteLine);
        return ok ? 0 : 1;
      }
    }
  }
}
