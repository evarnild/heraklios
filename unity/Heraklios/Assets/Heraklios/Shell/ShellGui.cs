using System.Collections.Generic;
using System.Text;
using Heraklios.Host.Dto;
using UnityEngine;

namespace Heraklios.Shell
{
  /// <summary>
  /// The shell's IMGUI half (§85, B17): the board is drawn with GL on a Repaint
  /// event, clicks come from IMGUI mouse events (so the active input handler does
  /// not matter), and the panel is plain GUILayout. Nothing here posts a request
  /// except in answer to a click on a button or a hex.
  /// </summary>
  public sealed partial class ShellBoard
  {
    private const float PanelWidth = 380f;
    private Vector2 questionScroll;
    private string hoverText = "";

    private void OnGUI()
    {
      Rect boardArea = new Rect(0, 0, Screen.width - PanelWidth, Screen.height);
      if (drawing.HasBoard)
      {
        drawing.Fit(boardArea);
        Event e = Event.current;
        if (e.type == EventType.Repaint) drawing.Draw(state, selectedUnit, DestinationKeys(), OptionKeys());
        if (e.type == EventType.MouseDown && e.button == 0 && boardArea.Contains(e.mousePosition)) OnBoardClick(e.mousePosition);
        if (e.type == EventType.MouseMove || e.type == EventType.Repaint) UpdateHover(e.mousePosition, boardArea);
      }
      DrawPanel();
    }

    // ------------------------------------------------------------------ selection and highlights

    /// <summary>Destinations the cached listing offers for the selected unit.</summary>
    private HashSet<long> DestinationKeys()
    {
      HashSet<long> keys = new HashSet<long>();
      if (listing == null || selectedUnit == null) return keys;
      foreach (SessionAction action in listing.Actions)
      {
        SessionAction_landMove land = action as SessionAction_landMove;
        if (land != null && land.UnitId == selectedUnit) keys.Add(BoardDrawing.KeyOf(land.To.Q, land.To.R));
        SessionAction_navalMove naval = action as SessionAction_navalMove;
        if (naval != null && naval.UnitId == selectedUnit) keys.Add(BoardDrawing.KeyOf(naval.To.Q, naval.To.R));
      }
      return keys;
    }

    /// <summary>The open retreat question's option hexes (they are also clickable).</summary>
    private HashSet<long> OptionKeys()
    {
      HashSet<long> keys = new HashSet<long>();
      Question_retreat retreat = question as Question_retreat;
      if (retreat == null) return keys;
      foreach (HexCoord hex in retreat.Options) keys.Add(BoardDrawing.KeyOf(hex.Q, hex.R));
      return keys;
    }

    private void OnBoardClick(Vector2 mouse)
    {
      if (Busy || listing == null || state == null) return;
      int q, r;
      if (!drawing.HexAt(mouse, out q, out r)) return;
      int answer = IndexOfRetreatAnswer(q, r);
      if (answer >= 0) { Apply(answer); return; }
      if (selectedUnit != null)
      {
        int move = IndexOfMove(selectedUnit, q, r);
        if (move >= 0) { Apply(move); return; }
      }
      selectedUnit = ActiveSeatUnitAt(q, r);
    }

    private int IndexOfRetreatAnswer(int q, int r)
    {
      for (int i = 0; i < listing.Actions.Count; i++)
      {
        SessionAction_answerRetreat a = listing.Actions[i] as SessionAction_answerRetreat;
        if (a != null && a.Hex.Q == q && a.Hex.R == r) return i;
      }
      return -1;
    }

    private int IndexOfMove(string unitId, int q, int r)
    {
      for (int i = 0; i < listing.Actions.Count; i++)
      {
        SessionAction_landMove land = listing.Actions[i] as SessionAction_landMove;
        if (land != null && land.UnitId == unitId && land.To.Q == q && land.To.R == r) return i;
        SessionAction_navalMove naval = listing.Actions[i] as SessionAction_navalMove;
        if (naval != null && naval.UnitId == unitId && naval.To.Q == q && naval.To.R == r) return i;
      }
      return -1;
    }

    private string ActiveSeatUnitAt(int q, int r)
    {
      int seat = ActiveSeat();
      foreach (Unit unit in state.Units)
      {
        if (!unit.Destroyed && unit.Owner == seat && unit.Position.Q == q && unit.Position.R == r) return unit.Id;
      }
      return null;
    }

    private int ActiveSeat()
    {
      return state.SeatOrder[state.ActivePlayerIndex];
    }

    private void UpdateHover(Vector2 mouse, Rect boardArea)
    {
      hoverText = "";
      int q, r;
      if (!boardArea.Contains(mouse) || !drawing.HexAt(mouse, out q, out r)) return;
      StringBuilder sb = new StringBuilder("(" + q + "," + r + ") " + drawing.TerrainAt(q, r));
      if (state != null)
      {
        foreach (Unit unit in state.Units)
        {
          if (!unit.Destroyed && unit.Position.Q == q && unit.Position.R == r) sb.Append("  ").Append(unit.TypeId).Append(" (seat ").Append(unit.Owner).Append(")");
        }
      }
      hoverText = sb.ToString();
    }

    // ------------------------------------------------------------------ panel

    private void DrawPanel()
    {
      GUILayout.BeginArea(new Rect(Screen.width - PanelWidth + 8, 8, PanelWidth - 16, Screen.height - 16), GUI.skin.box);
      GUILayout.Label(StampLine());
      GUILayout.Label(StatusLine());
      if (error != null) GUILayout.Label("<color=#ff5050>" + error + "</color>", RichStyle());
      DrawButtons();
      DrawState();
      DrawQuestion();
      DrawLastStep();
      if (!string.IsNullOrEmpty(demoNote)) GUILayout.Label(demoNote);
      GUILayout.Label(hoverText);
      lock (parityLock) { if (parityLog.Length > 0) GUILayout.Label(parityLog); }
      GUILayout.EndArea();
    }

    private static GUIStyle RichStyle()
    {
      GUIStyle style = new GUIStyle(GUI.skin.label);
      style.richText = true;
      style.wordWrap = true;
      return style;
    }

    private string StampLine()
    {
      if (worker == null || worker.Stamp == null) return "stamp: (batch run or engine not started)";
      return "engine " + worker.Stamp.EngineCommit.Substring(0, System.Math.Min(8, worker.Stamp.EngineCommit.Length)) +
        (worker.Stamp.Dirty ? " dirty" : "") + ", protocol " + worker.Stamp.ProtocolHash.Substring(0, System.Math.Min(12, worker.Stamp.ProtocolHash.Length));
    }

    private string StatusLine()
    {
      if (Busy)
      {
        return "Engine working... " + pendingMethod + " " + ((Time.realtimeSinceStartup - pendingSince) * 1000f).ToString("F0") + " ms";
      }
      string timing = lastMethod == null ? "" : "  (last: " + lastMethod + " " + lastMs.ToString("F1") + " ms)";
      return status + timing;
    }

    private void DrawButtons()
    {
      GUILayout.BeginHorizontal();
      GUI.enabled = !Busy && configJson != null;
      if (GUILayout.Button("Run demo")) StartDemo();
      if (GUILayout.Button("New game")) NewGame();
      GUI.enabled = !Busy && listing != null && question == null && IndexOfKind("endPhase") >= 0;
      if (GUILayout.Button("End phase")) Apply(IndexOfKind("endPhase"));
      GUI.enabled = !Busy && worker != null;
      if (GUILayout.Button("Run parity")) RunParityButton();
      GUI.enabled = true;
      GUILayout.EndHorizontal();
      fast = GUILayout.Toggle(fast, "Fast demo");
    }

    private void DrawState()
    {
      if (state == null) return;
      GUILayout.Label("turn " + state.TurnNumber + "  " + state.Phase + "  active seat " + ActiveSeat() + (state.GameOver ? "  GAME OVER" : ""));
      GUILayout.Label("selected: " + (selectedUnit ?? "(none)") + "   destinations: " + DestinationKeys().Count);
    }

    private void DrawQuestion()
    {
      if (question == null || listing == null) return;
      GUILayout.Label("Question for seat " + QuestionPlayer() + ": " + question.Kind);
      questionScroll = GUILayout.BeginScrollView(questionScroll, GUILayout.Height(140));
      GUI.enabled = !Busy;
      for (int i = 0; i < listing.Actions.Count; i++)
      {
        if (GUILayout.Button(listing.Descriptions[i])) Apply(i);
      }
      GUI.enabled = true;
      GUILayout.EndScrollView();
    }

    private int QuestionPlayer()
    {
      Question_retreat retreat = question as Question_retreat;
      if (retreat != null) return retreat.Player;
      Question_pushTarget push = question as Question_pushTarget;
      if (push != null) return push.Player;
      Question_advance advance = question as Question_advance;
      if (advance != null) return advance.Player;
      Question_exchangeSacrifice sacrifice = question as Question_exchangeSacrifice;
      return sacrifice != null ? sacrifice.Player : -1;
    }

    private void DrawLastStep()
    {
      if (lastStep == null) return;
      StringBuilder sb = new StringBuilder("last: " + (lastStep.Result == null ? "?" : lastStep.Result.Kind));
      HostStepResult_landAttack attack = lastStep.Result as HostStepResult_landAttack;
      if (attack != null) sb.Append(" ").Append(attack.Detail.RatioLabel).Append(" die ").Append(attack.Detail.RawDieRoll).Append(" -> ").Append(attack.Outcome.Result);
      foreach (SessionEvent e in lastStep.Events) sb.Append("\n  ").Append(Describe(e));
      GUILayout.Label(sb.ToString());
    }

    private static string Describe(SessionEvent e)
    {
      SessionEvent_retreat retreat = e as SessionEvent_retreat;
      if (retreat != null) return "retreat " + retreat.UnitId + " to (" + retreat.Hex.Q + "," + retreat.Hex.R + ")";
      SessionEvent_advance advance = e as SessionEvent_advance;
      if (advance != null) return "advance " + advance.UnitId + " to (" + advance.Hex.Q + "," + advance.Hex.R + ")";
      SessionEvent_push push = e as SessionEvent_push;
      if (push != null) return "push " + push.UnitId + " takes the hex of " + push.PushedId;
      SessionEvent_eliminated gone = e as SessionEvent_eliminated;
      if (gone != null) return "eliminated " + gone.UnitId;
      return e.Kind;
    }
  }
}
