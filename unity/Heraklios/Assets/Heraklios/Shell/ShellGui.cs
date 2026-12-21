using System.Collections.Generic;
using System.Text;
using Heraklios.Host;
using Heraklios.Host.Dto;
using UnityEngine;

namespace Heraklios.Shell
{
  /// <summary>
  /// The shell's IMGUI half (§85, B17; §93): the board is drawn with GL on a Repaint
  /// event, clicks come from IMGUI mouse events (so the active input handler does
  /// not matter), and the panel is plain GUILayout. Nothing here posts a request
  /// except in answer to a click on a button or a hex. Which click means what is
  /// decided from the engine's listing alone; the engine decides what is legal.
  /// </summary>
  public sealed partial class ShellBoard
  {
    private const float PanelWidth = 400f;
    private string hoverText = "";
    private readonly Highlights highlights = new Highlights();

    private void OnGUI()
    {
      Rect boardArea = new Rect(0, 0, Screen.width - PanelWidth, Screen.height);
      if (drawing.HasBoard)
      {
        drawing.Fit(boardArea);
        Event e = Event.current;
        if (e.type == EventType.Repaint)
        {
          FillHighlights();
          drawing.Draw(state, selectedUnit, highlights);
        }
        if (e.type == EventType.MouseDown && e.button == 0 && boardArea.Contains(e.mousePosition))
        {
          Vector2 click = e.mousePosition;
          Defer(() => OnBoardClick(click));
        }
        if (e.type == EventType.MouseMove || e.type == EventType.Repaint) UpdateHover(e.mousePosition, boardArea);
      }
      DrawPanel();
    }

    // ------------------------------------------------------------------ selection and highlights

    private void FillHighlights()
    {
      highlights.Destinations.Clear();
      highlights.Options.Clear();
      highlights.Attackers.Clear();
      highlights.Eligible.Clear();
      highlights.Defenders.Clear();
      if (state == null) return;
      AddDestinations(highlights.Destinations);
      AddOptions(highlights.Options);
      foreach (string id in group.Attackers) AddUnitHex(highlights.Attackers, id);
      foreach (string id in group.Defenders) AddUnitHex(highlights.Defenders, id);
      foreach (string id in group.Eligible)
      {
        if (!group.Defenders.Contains(id)) AddUnitHex(highlights.Eligible, id);
      }
    }

    private void AddUnitHex(HashSet<long> keys, string id)
    {
      Unit unit = UnitById(id);
      if (unit != null) keys.Add(BoardDrawing.KeyOf(unit.Position.Q, unit.Position.R));
    }

    /// <summary>Destinations the cached listing offers for the selected unit.</summary>
    private void AddDestinations(HashSet<long> keys)
    {
      if (listing == null || selectedUnit == null) return;
      foreach (SessionAction action in listing.Actions)
      {
        SessionAction_landMove land = action as SessionAction_landMove;
        if (land != null && land.UnitId == selectedUnit) keys.Add(BoardDrawing.KeyOf(land.To.Q, land.To.R));
        SessionAction_navalMove naval = action as SessionAction_navalMove;
        if (naval != null && naval.UnitId == selectedUnit) keys.Add(BoardDrawing.KeyOf(naval.To.Q, naval.To.R));
      }
    }

    private int DestinationCount()
    {
      HashSet<long> keys = new HashSet<long>();
      AddDestinations(keys);
      return keys.Count;
    }

    /// <summary>What the open question can be answered by clicking: retreat hexes, push or advance candidates.</summary>
    private void AddOptions(HashSet<long> keys)
    {
      Question_retreat retreat = question as Question_retreat;
      if (retreat != null)
      {
        foreach (HexCoord hex in retreat.Options) keys.Add(BoardDrawing.KeyOf(hex.Q, hex.R));
        return;
      }
      Question_pushTarget push = question as Question_pushTarget;
      if (push != null) foreach (string id in push.CandidateIds) AddUnitHex(keys, id);
      Question_advance advance = question as Question_advance;
      if (advance != null) foreach (string id in advance.CandidateIds) AddUnitHex(keys, id);
    }

    private Unit UnitById(string id)
    {
      if (state == null) return null;
      foreach (Unit unit in state.Units)
      {
        if (unit.Id == id) return unit;
      }
      return null;
    }

    private Unit UnitAt(int q, int r)
    {
      foreach (Unit unit in state.Units)
      {
        if (!unit.Destroyed && unit.Position.Q == q && unit.Position.R == r) return unit;
      }
      return null;
    }

    private int ActiveSeat()
    {
      return state.SeatOrder[state.ActivePlayerIndex];
    }

    // ------------------------------------------------------------------ clicks (B3-B7)

    private void OnBoardClick(Vector2 mouse)
    {
      if (Busy || listing == null || state == null || demoRunning || mode != Mode.Playing || slotsOpen) return;
      int q, r;
      if (!drawing.HexAt(mouse, out q, out r)) return;
      Unit clicked = UnitAt(q, r);
      if (question != null)
      {
        int answer = IndexOfRetreatAnswer(q, r);
        if (answer < 0 && clicked != null) answer = IndexOfUnitAnswer(clicked.Id);
        if (answer >= 0) Apply(answer);
        return;
      }
      if (state.GameOver) return;
      if (selectedUnit != null)
      {
        int move = IndexOfMove(selectedUnit, q, r);
        if (move < 0 && clicked != null) move = IndexOfSwap(selectedUnit, clicked.Id);
        if (move < 0 && clicked != null) move = IndexOfBoard(selectedUnit, clicked.Id);
        if (move >= 0) { Apply(move); return; }
      }
      if (state.Phase == "combat") { ClickInCombat(clicked); return; }
      selectedUnit = clicked != null && clicked.Owner == ActiveSeat() ? clicked.Id : null;
    }

    /// <summary>
    /// B6 as amended: any of the active player's units joins or leaves the group
    /// (the engine refuses a bad group at Attack), except a ship the listing offers a
    /// <c>board</c> for, which is selected for boarding (B5). An enemy is toggled as a
    /// defender only if the engine named it in <c>attackTargets</c>.
    /// </summary>
    private void ClickInCombat(Unit clicked)
    {
      if (clicked == null) return;
      if (clicked.Owner == ActiveSeat())
      {
        if (HasBoardAction(clicked.Id)) { selectedUnit = clicked.Id; return; }
        selectedUnit = null;
        group.ToggleAttacker(clicked.Id);
        RefreshTargets();
        return;
      }
      if (group.Eligible.Contains(clicked.Id)) group.ToggleDefender(clicked.Id);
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

    private int IndexOfUnitAnswer(string unitId)
    {
      for (int i = 0; i < listing.Actions.Count; i++)
      {
        SessionAction_answerPushTarget push = listing.Actions[i] as SessionAction_answerPushTarget;
        if (push != null && push.UnitId == unitId) return i;
        SessionAction_answerAdvance advance = listing.Actions[i] as SessionAction_answerAdvance;
        if (advance != null && advance.UnitId == unitId) return i;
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

    /// <summary>A listed swap names its pair once, the lower id as <c>unitId</c>; either unit of the pair may be selected (B4).</summary>
    private int IndexOfSwap(string selected, string other)
    {
      for (int i = 0; i < listing.Actions.Count; i++)
      {
        SessionAction_landSwap swap = listing.Actions[i] as SessionAction_landSwap;
        if (swap == null) continue;
        if ((swap.UnitId == selected && swap.OtherId == other) || (swap.UnitId == other && swap.OtherId == selected)) return i;
      }
      return -1;
    }

    private int IndexOfBoard(string attacker, string defender)
    {
      for (int i = 0; i < listing.Actions.Count; i++)
      {
        SessionAction_board board = listing.Actions[i] as SessionAction_board;
        if (board != null && board.AttackerId == attacker && board.DefenderId == defender) return i;
      }
      return -1;
    }

    private bool HasBoardAction(string attacker)
    {
      for (int i = 0; i < listing.Actions.Count; i++)
      {
        SessionAction_board board = listing.Actions[i] as SessionAction_board;
        if (board != null && board.AttackerId == attacker) return true;
      }
      return false;
    }

    private int IndexOfRotate(string unitId, int direction)
    {
      if (listing == null) return -1;
      for (int i = 0; i < listing.Actions.Count; i++)
      {
        SessionAction_navalRotate rotate = listing.Actions[i] as SessionAction_navalRotate;
        if (rotate != null && rotate.UnitId == unitId && rotate.Direction == direction) return i;
      }
      return -1;
    }

    private int IndexOfRam(string unitId)
    {
      if (listing == null) return -1;
      for (int i = 0; i < listing.Actions.Count; i++)
      {
        SessionAction_ram ram = listing.Actions[i] as SessionAction_ram;
        if (ram != null && ram.UnitId == unitId) return i;
      }
      return -1;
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
          if (!unit.Destroyed && unit.Position.Q == q && unit.Position.R == r)
          {
            sb.Append("  ").Append(unit.TypeId).Append(" ").Append(unit.Id).Append(" (").Append(PlayLog.PlayerName(state, unit.Owner)).Append(")");
          }
        }
      }
      hoverText = sb.ToString();
    }

    // ------------------------------------------------------------------ panel frame

    private void DrawPanel()
    {
      GUILayout.BeginArea(new Rect(Screen.width - PanelWidth + 8, 8, PanelWidth - 16, Screen.height - 16), GUI.skin.box);
      GUILayout.Label(StampLine());
      GUILayout.Label(StatusLine());
      if (error != null) GUILayout.Label("<color=#ff5050>" + error + "</color>", RichStyle());
      if (slotsOpen) DrawSlots();
      else if (mode == Mode.Setup) DrawSetup();
      else DrawPlay();
      DrawLog();
      DrawCounters();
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

    /// <summary>AC10: the proof that calls run off the main thread and that <c>legal</c> follows game changes, not frames.</summary>
    private void DrawCounters()
    {
      if (worker == null) return;
      GUILayout.Label("engine calls " + worker.EngineCalls + ", main thread " + worker.OffThreadCalls + ", legal " + worker.LegalCalls +
        ", changes " + (worker.AppliedCount + worker.GamesStarted));
    }
  }
}
