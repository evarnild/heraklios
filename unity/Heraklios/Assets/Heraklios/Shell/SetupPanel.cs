using System.Collections.Generic;
using UnityEngine;

namespace Heraklios.Shell
{
  /// <summary>
  /// The setup panel (§93, B1). It collects the choices and posts <c>setupConfig</c>;
  /// the engine builds the config (default armies, seeded edges), the shell writes the
  /// names and options onto it as JSON text (<c>ConfigEdit</c>), and <c>newGame</c> deploys.
  /// </summary>
  public sealed partial class ShellBoard
  {
    private int setupPlayers = 2;
    private readonly string[] setupNames = { "Player 1", "Player 2", "Player 3", "Player 4" };
    private bool setupSeveralVsSeveral = true;
    private bool setupRandomOrder;
    private bool setupSwaps = true;
    private string setupRoundLimitText = "";
    private string setupSeedText = "1";

    private string CombatModeValue()
    {
      return setupSeveralVsSeveral ? "multi-defender" : "single-defender";
    }

    private List<string> SetupNames()
    {
      List<string> names = new List<string>();
      for (int i = 0; i < setupPlayers; i++) names.Add(setupNames[i]);
      return names;
    }

    private void DrawSetup()
    {
      GUILayout.Label("New game");
      GUILayout.BeginHorizontal();
      GUILayout.Label("Players");
      for (int n = 2; n <= 4; n++)
      {
        int count = n;
        if (GUILayout.Toggle(setupPlayers == n, n.ToString(), GUI.skin.button) && setupPlayers != n) Defer(() => setupPlayers = count);
      }
      GUILayout.EndHorizontal();
      for (int i = 0; i < setupPlayers; i++)
      {
        GUILayout.BeginHorizontal();
        GUILayout.Label("Name " + (i + 1), GUILayout.Width(70));
        setupNames[i] = GUILayout.TextField(setupNames[i], 24);
        GUILayout.EndHorizontal();
      }
      setupSeveralVsSeveral = GUILayout.Toggle(setupSeveralVsSeveral, "Group attacks: several units vs. several (off: vs. one)");
      setupRandomOrder = GUILayout.Toggle(setupRandomOrder, "Randomized turn order");
      setupSwaps = GUILayout.Toggle(setupSwaps, "Swaps allowed");
      GUILayout.BeginHorizontal();
      GUILayout.Label("Round limit", GUILayout.Width(90));
      setupRoundLimitText = GUILayout.TextField(setupRoundLimitText, 4);
      GUILayout.Label("(empty: off)");
      GUILayout.EndHorizontal();
      GUILayout.BeginHorizontal();
      GUILayout.Label("Seed", GUILayout.Width(90));
      setupSeedText = GUILayout.TextField(setupSeedText, 10);
      if (GUILayout.Button("Random")) setupSeedText = RandomSeed().ToString();
      GUILayout.EndHorizontal();

      GUILayout.BeginHorizontal();
      GUI.enabled = !Busy && worker != null && worker.Ready;
      if (GUILayout.Button("Start")) Defer(() => StartFromSetup());
      if (GUILayout.Button("Load")) Defer(() => OpenSlots(false));
      GUI.enabled = !Busy && configJson != null;
      if (GUILayout.Button("Run demo")) Defer(() => StartDemo());
      GUI.enabled = !Busy && worker != null;
      if (GUILayout.Button("Run parity")) Defer(() => RunParityButton());
      GUI.enabled = true;
      GUILayout.EndHorizontal();
      fast = GUILayout.Toggle(fast, "Fast demo");
    }

    private void StartFromSetup()
    {
      int seed;
      if (!int.TryParse(setupSeedText, out seed) || seed < 1)
      {
        error = "The seed must be a whole number from 1.";
        return;
      }
      int? roundLimit = null;
      if (setupRoundLimitText.Trim().Length > 0)
      {
        int limit;
        if (!int.TryParse(setupRoundLimitText, out limit) || limit < 1)
        {
          error = "The round limit must be a whole number from 1, or empty.";
          return;
        }
        roundLimit = limit;
      }
      error = null;
      pendingSeed = seed;
      pendingRoundLimit = roundLimit;
      demoRunning = false;
      SendFor("start", "setupConfig", setupPlayers, seed);
    }
  }
}
