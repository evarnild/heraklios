using System.IO;
using Heraklios.Shell;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;

namespace Heraklios.EditorTools
{
  /// <summary>
  /// Makes Assets/Scenes/Shell.unity (B17): a camera and one ShellBoard object.
  /// The scene file is committed; this recreates it when it is missing (menu:
  /// Heraklios > Create Shell Scene) and never overwrites an existing one.
  /// </summary>
  public static class ShellSceneCreator
  {
    [MenuItem("Heraklios/Create Shell Scene")]
    public static void CreateFromMenu()
    {
      EnsureScene();
    }

    public static void EnsureScene()
    {
      if (File.Exists(BuildWindows.ScenePath)) return;
      Directory.CreateDirectory(Path.GetDirectoryName(BuildWindows.ScenePath));
      Scene scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
      GameObject cameraObject = new GameObject("Main Camera");
      Camera camera = cameraObject.AddComponent<Camera>();
      camera.clearFlags = CameraClearFlags.SolidColor;
      camera.backgroundColor = new Color(0.08f, 0.09f, 0.11f);
      cameraObject.tag = "MainCamera";
      GameObject board = new GameObject("ShellBoard");
      board.AddComponent<ShellBoard>();
      EditorSceneManager.SaveScene(scene, BuildWindows.ScenePath);
      AssetDatabase.Refresh();
    }
  }
}
