using System.Collections.Generic;
using System.IO;
using UnityEditor;
using UnityEditor.Build;
using UnityEngine;
using UnityEngine.Rendering;

namespace Heraklios.EditorTools
{
  /// <summary>
  /// Batch entries (B14): `Heraklios.EditorTools.BuildWindows.Build` makes the
  /// Windows x64 player at Build/Heraklios.exe (Mono, no IL stripping, because
  /// ClearScript and Newtonsoft are reflection-heavy and netstandard 2.1).
  /// `Sprites/Default` is added to the always-included shaders so the board
  /// material exists in the player (the probe found it was stripped otherwise).
  /// </summary>
  public static class BuildWindows
  {
    public const string ScenePath = "Assets/Scenes/Shell.unity";

    public static void Build()
    {
      ShellSceneCreator.EnsureScene();
      Configure();
      string output = Path.Combine("Build", "Heraklios.exe");
      Directory.CreateDirectory("Build");
      BuildPlayerOptions options = new BuildPlayerOptions
      {
        scenes = new[] { ScenePath },
        locationPathName = output,
        target = BuildTarget.StandaloneWindows64,
        options = BuildOptions.None,
      };
      var report = BuildPipeline.BuildPlayer(options);
      if (report.summary.result != UnityEditor.Build.Reporting.BuildResult.Succeeded)
      {
        Debug.LogError("Build failed: " + report.summary.result);
        EditorApplication.Exit(1);
        return;
      }
      Debug.Log("Build succeeded: " + output);
      EditorApplication.Exit(0);
    }

    /// <summary>Player settings the shell needs; applied by Build() before each player build.</summary>
    public static void Configure()
    {
      NamedBuildTarget standalone = NamedBuildTarget.Standalone;
      PlayerSettings.SetScriptingBackend(standalone, ScriptingImplementation.Mono2x);
      PlayerSettings.SetApiCompatibilityLevel(standalone, ApiCompatibilityLevel.NET_Standard);
      PlayerSettings.SetManagedStrippingLevel(standalone, ManagedStrippingLevel.Disabled);
      PlayerSettings.runInBackground = true;
      PlayerSettings.productName = "Heraklios";
      IncludeShader("Sprites/Default");
    }

    private static void IncludeShader(string name)
    {
      Shader shader = Shader.Find(name);
      if (shader == null) return;
      SerializedObject graphics = new SerializedObject(AssetDatabase.LoadAssetAtPath<Object>("ProjectSettings/GraphicsSettings.asset"));
      SerializedProperty list = graphics.FindProperty("m_AlwaysIncludedShaders");
      for (int i = 0; i < list.arraySize; i++)
      {
        if (list.GetArrayElementAtIndex(i).objectReferenceValue == shader) return;
      }
      list.arraySize++;
      list.GetArrayElementAtIndex(list.arraySize - 1).objectReferenceValue = shader;
      graphics.ApplyModifiedProperties();
    }
  }
}
