using System.Collections.Generic;
using UnityEngine;
using Heraklios.Host;
using Heraklios.Host.Dto;

namespace Heraklios.Shell
{
  /// <summary>
  /// The panel during play (§93, B3-B11): whose turn, the buttons the listing allows,
  /// the open question's prompt and answers, the game-over result, and the log.
  /// Every button is enabled from the engine's listing; the shell decides no rule.
  /// </summary>
  public sealed partial class ShellBoard
  {
    private Vector2 logScroll;
    private int logSeen;

    private void DrawPlay()
    {
      if (state == null) return;
      GUILayout.Label("Turn " + state.TurnNumber + "  " + state.Phase + "  -  " + PlayLog.PlayerName(state, ActiveSeat()) +
        (state.RoundLimit.HasValue ? "  (round limit " + state.RoundLimit.Value + ")" : ""));
      DrawGameButtons();
      if (state.GameOver) { DrawGameOver(); return; }
      DrawSelection();
      DrawCombatButtons();
      DrawQuestion();
      if (!string.IsNullOrEmpty(demoNote)) GUILayout.Label(demoNote);
    }

    private void DrawGameButtons()
    {
      GUILayout.BeginHorizontal();
      GUI.enabled = !Busy && listing != null && question == null && !state.GameOver && IndexOfKind("endPhase") >= 0;
      if (GUILayout.Button("End phase")) Defer(() => Apply(IndexOfKind("endPhase")));
      GUI.enabled = !Busy && question == null && slots != null;
      if (GUILayout.Button("Save")) Defer(() => OpenSlots(true));
      GUI.enabled = !Busy && slots != null;
      if (GUILayout.Button("Load")) Defer(() => OpenSlots(false));
      GUI.enabled = !Busy;
      if (GUILayout.Button("New game")) Defer(() => ReturnToSetup());
      GUI.enabled = true;
      GUILayout.EndHorizontal();
    }

    private void ReturnToSetup()
    {
      demoRunning = false;
      demoNote = "";
      ClearGame();
      mode = Mode.Setup;
    }

    private void DrawGameOver()
    {
      GUILayout.Label("<b>GAME OVER: " + PlayLog.GameOverText(state) + "</b>", RichStyle());
    }

    /// <summary>The selected unit and the ship buttons the listing offers for it (B5).</summary>
    private void DrawSelection()
    {
      if (selectedUnit == null || question != null) return;
      Unit unit = UnitById(selectedUnit);
      GUILayout.Label("Selected: " + (unit == null ? selectedUnit : unit.TypeId + " " + unit.Id) + "   destinations: " + DestinationCount());
      // The engine's direction +1 is counter-clockwise, as in the web game (BoardScene.ts:547, hexRender.ts:56).
      int left = IndexOfRotate(selectedUnit, 1), right = IndexOfRotate(selectedUnit, -1), ram = IndexOfRam(selectedUnit);
      if (left < 0 && right < 0 && ram < 0) return;
      GUILayout.BeginHorizontal();
      GUI.enabled = !Busy && left >= 0;
      if (GUILayout.Button("Turn left")) Defer(() => Apply(left));
      GUI.enabled = !Busy && right >= 0;
      if (GUILayout.Button("Turn right")) Defer(() => Apply(right));
      GUI.enabled = !Busy && ram >= 0;
      if (GUILayout.Button("Ram")) Defer(() => Apply(ram));
      GUI.enabled = true;
      GUILayout.EndHorizontal();
    }

    private void DrawCombatButtons()
    {
      if (state.Phase != "combat" || question != null) return;
      GUILayout.Label("Attack group: " + group.Attackers.Count + " attacker(s), " + group.Defenders.Count + " defender(s)");
      GUILayout.BeginHorizontal();
      GUI.enabled = !Busy && group.Attackers.Count > 0 && group.Defenders.Count > 0;
      if (GUILayout.Button("Attack")) Defer(() => AttackWithGroup());
      GUI.enabled = !Busy && (group.Attackers.Count > 0 || group.Defenders.Count > 0);
      if (GUILayout.Button("Clear")) Defer(() => group.Clear());
      GUI.enabled = true;
      GUILayout.EndHorizontal();
    }

    /// <summary>B7: the prompt names the seat addressed; the choices are exactly the listing's answers.</summary>
    private void DrawQuestion()
    {
      if (question == null || listing == null) return;
      string text;
      int player;
      if (!PlayLog.Describe(question, state, out text, out player)) return;
      GUILayout.Label("<b>" + PlayLog.PlayerName(state, player) + " must answer: " + text + "</b>", RichStyle());
      if (question is Question_retreat) GUILayout.Label("Click an orange hex.");
      else if (question is Question_pushTarget) GUILayout.Label("Click an orange unit.");
      else if (question is Question_advance) GUILayout.Label("Click an orange unit, or:");
      GUI.enabled = !Busy;
      for (int i = 0; i < listing.Actions.Count; i++)
      {
        int index = i;
        SessionAction_answerAdvance none = listing.Actions[i] as SessionAction_answerAdvance;
        if (none != null && none.UnitId == null && GUILayout.Button("Don't advance")) Defer(() => Apply(index));
        SessionAction_answerSacrifice sacrifice = listing.Actions[i] as SessionAction_answerSacrifice;
        if (sacrifice != null && GUILayout.Button("Sacrifice: " + UnitNames(sacrifice.UnitIds))) Defer(() => Apply(index));
      }
      GUI.enabled = true;
    }

    private string UnitNames(IList<string> ids)
    {
      List<string> names = new List<string>();
      foreach (string id in ids) names.Add(PlayLog.UnitText(state, id));
      return string.Join(", ", names);
    }

    private void DrawLog()
    {
      if (log.Lines.Count != logSeen)
      {
        logSeen = log.Lines.Count;
        logScroll.y = float.MaxValue;
      }
      logScroll = GUILayout.BeginScrollView(logScroll, GUILayout.Height(Mathf.Max(120f, Screen.height * 0.32f)));
      GUIStyle wrap = new GUIStyle(GUI.skin.label);
      wrap.wordWrap = true;
      wrap.fontSize = 11;
      foreach (string line in log.Lines) GUILayout.Label(line, wrap);
      GUILayout.EndScrollView();
    }
  }
}
