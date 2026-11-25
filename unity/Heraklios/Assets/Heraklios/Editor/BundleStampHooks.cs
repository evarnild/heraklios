using System.Diagnostics;
using System.IO;
using UnityEditor;
using UnityEditor.Build;
using UnityEditor.Build.Reporting;
using UnityEngine;

namespace Heraklios.EditorTools
{
  /// <summary>
  /// B7: before Play and before a player build, ask Node whether the bundle is
  /// stale (`node scripts/unity-bundle.mjs --check`). The stamp algorithm lives
  /// in Node; this only runs it and reports its refusal, which names the command.
  /// </summary>
  public static class BundleStampCheck
  {
    /// <summary>Null when fresh, else the refusal text.</summary>
    public static string Run()
    {
      string repo = Path.GetFullPath(Path.Combine(Application.dataPath, "..", "..", ".."));
      ProcessStartInfo info = new ProcessStartInfo("node", "scripts/unity-bundle.mjs --check")
      {
        WorkingDirectory = repo,
        UseShellExecute = false,
        RedirectStandardOutput = true,
        RedirectStandardError = true,
        CreateNoWindow = true,
      };
      try
      {
        using (Process p = Process.Start(info))
        {
          string stderr = p.StandardError.ReadToEnd();
          p.StandardOutput.ReadToEnd();
          p.WaitForExit();
          return p.ExitCode == 0 ? null : stderr.Trim();
        }
      }
      catch (System.Exception e)
      {
        return "cannot run `node scripts/unity-bundle.mjs --check` (is Node on PATH?): " + e.Message;
      }
    }
  }

  /// <summary>Entering Play with a stale bundle stops Play and logs why.</summary>
  [InitializeOnLoad]
  public static class PlayStampHook
  {
    static PlayStampHook()
    {
      EditorApplication.playModeStateChanged += OnChange;
    }

    private static void OnChange(PlayModeStateChange change)
    {
      if (change != PlayModeStateChange.ExitingEditMode) return;
      string refusal = BundleStampCheck.Run();
      if (refusal == null) return;
      EditorApplication.isPlaying = false;
      UnityEngine.Debug.LogError("Play refused. " + refusal);
    }
  }

  /// <summary>A player build with a stale bundle fails here.</summary>
  public sealed class BuildStampHook : IPreprocessBuildWithReport
  {
    public int callbackOrder { get { return 0; } }

    public void OnPreprocessBuild(BuildReport report)
    {
      string refusal = BundleStampCheck.Run();
      if (refusal != null) throw new BuildFailedException("Build refused. " + refusal);
    }
  }
}
