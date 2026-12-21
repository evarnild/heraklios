using System.Collections.Generic;
using System.Text;
using Heraklios.Host.Dto;
using Newtonsoft.Json.Linq;

namespace Heraklios.Host
{
  /// <summary>
  /// The message log (§93, B11): English lines built from what the engine returned,
  /// the last <see cref="Capacity"/> kept. The wording is the shell's own (the web
  /// game's text tables can't be read from C#). It states only what the engine
  /// said and computes nothing: no odds, no range, no rule.
  /// </summary>
  public sealed class PlayLog
  {
    public const int Capacity = 300;

    private readonly List<string> lines = new List<string>();

    public IList<string> Lines { get { return lines; } }

    public void Add(string line)
    {
      lines.Add(line);
      if (lines.Count > Capacity) lines.RemoveRange(0, lines.Count - Capacity);
    }

    public static string PlayerName(GameState state, int seat)
    {
      if (state != null)
      {
        foreach (Player p in state.Players)
        {
          if (p.Id == seat) return p.Name;
        }
      }
      return "Player " + (seat + 1);
    }

    private static Unit Find(GameState state, string id)
    {
      if (state == null) return null;
      foreach (Unit u in state.Units)
      {
        if (u.Id == id) return u;
      }
      return null;
    }

    /// <summary>"typeId id", the type from the state when the unit is there.</summary>
    public static string UnitText(GameState state, string id)
    {
      Unit u = Find(state, id);
      return u == null ? id : u.TypeId + " " + id;
    }

    private static string UnitText(Unit u)
    {
      return u == null ? "?" : u.TypeId + " " + u.Id;
    }

    private static string At(HexCoord hex)
    {
      return "(" + hex.Q + "," + hex.R + ")";
    }

    private static string JoinUnits(GameState state, IEnumerable<string> ids)
    {
      List<string> parts = new List<string>();
      foreach (string id in ids) parts.Add(UnitText(state, id));
      return string.Join(", ", parts);
    }

    /// <summary>
    /// One line per applied action, then one per event. <paramref name="before"/> is
    /// the state the action was applied to; <paramref name="after"/> the state after it.
    /// <paramref name="attackerIds"/> and <paramref name="defenderIds"/> are the group
    /// the player chose, for a land attack (the result carries only the attackers).
    /// </summary>
    public void Step(HostStep step, GameState before, GameState after, IList<string> attackerIds, IList<string> defenderIds)
    {
      if (step == null) return;
      string who = before == null ? "" : PlayerName(before, before.SeatOrder[before.ActivePlayerIndex]) + ": ";
      string line = step.Result == null ? null : Describe(step.Result, before, attackerIds, defenderIds);
      if (line != null) Add(who + line);
      if (step.Events != null)
      {
        foreach (SessionEvent e in step.Events) Add("  " + Describe(e, after ?? before));
      }
    }

    private static string Describe(HostStepResult result, GameState before, IList<string> attackerIds, IList<string> defenderIds)
    {
      HostStepResult_landMove move = result as HostStepResult_landMove;
      if (move != null) return UnitText(move.Unit) + " moves to " + At(move.Unit.Position) + (move.Charged ? " (charge)" : "");
      HostStepResult_landSwap swap = result as HostStepResult_landSwap;
      if (swap != null) return UnitText(swap.Unit) + " swaps places with " + UnitText(swap.Other);
      HostStepResult_navalMove sail = result as HostStepResult_navalMove;
      if (sail != null) return UnitText(sail.Unit) + " sails to " + At(sail.Unit.Position) + ", facing " + sail.Unit.Facing;
      HostStepResult_navalRotate turn = result as HostStepResult_navalRotate;
      if (turn != null) return UnitText(turn.Unit) + " turns to facing " + turn.Unit.Facing;
      HostStepResult_ram ram = result as HostStepResult_ram;
      if (ram != null)
      {
        return UnitText(ram.Attacker) + " rams " + UnitText(ram.Defender) + ": die " + ram.DieRoll + (ram.Bonus != 0 ? " (bonus " + ram.Bonus + ")" : "") + ", " + (ram.Hit ? "hit" : "miss");
      }
      HostStepResult_board board = result as HostStepResult_board;
      if (board != null)
      {
        return UnitText(board.Attacker) + " boards " + UnitText(board.Defender) + ": " + board.AttackForce + " against " + board.DefenseForce +
          ", die " + board.DieRoll + ", " + (board.Result == null ? "no result" : board.Result.Side + " loses " + board.Result.EquipmentLoss);
      }
      HostStepResult_landAttack attack = result as HostStepResult_landAttack;
      if (attack != null) return DescribeAttack(attack, before, attackerIds, defenderIds);
      if (result is HostStepResult_endPhase) return "ends the " + (before == null ? "" : before.Phase + " ") + "phase";
      if (result is HostStepResult_answer) return null; // the answer itself is logged when it is chosen
      return result.Kind;
    }

    private static string DescribeAttack(HostStepResult_landAttack attack, GameState before, IList<string> attackerIds, IList<string> defenderIds)
    {
      StringBuilder sb = new StringBuilder();
      sb.Append(attackerIds != null ? JoinUnits(before, attackerIds) : "attack");
      if (defenderIds != null) sb.Append(" attack ").Append(JoinUnits(before, defenderIds));
      LandAttackDetail d = attack.Detail;
      if (d != null)
      {
        sb.Append(": odds ").Append(d.RatioLabel).Append(", die ").Append(d.RawDieRoll);
        if (d.ModifiedDieRoll != d.RawDieRoll) sb.Append(" (modified ").Append(d.ModifiedDieRoll).Append(")");
        sb.Append(" -> ").Append(d.Result);
      }
      return sb.ToString();
    }

    private static string Describe(SessionEvent e, GameState state)
    {
      SessionEvent_retreat retreat = e as SessionEvent_retreat;
      if (retreat != null) return UnitText(state, retreat.UnitId) + " retreats to " + At(retreat.Hex);
      SessionEvent_advance advance = e as SessionEvent_advance;
      if (advance != null) return UnitText(state, advance.UnitId) + " advances to " + At(advance.Hex);
      SessionEvent_push push = e as SessionEvent_push;
      if (push != null) return UnitText(state, push.UnitId) + " pushes " + UnitText(state, push.PushedId);
      SessionEvent_eliminated gone = e as SessionEvent_eliminated;
      if (gone != null) return UnitText(state, gone.UnitId) + " is eliminated";
      SessionEvent_sacrifice sacrifice = e as SessionEvent_sacrifice;
      if (sacrifice != null) return "sacrificed: " + JoinUnits(state, sacrifice.UnitIds);
      SessionEvent_driftStarted drift = e as SessionEvent_driftStarted;
      if (drift != null) return UnitText(state, drift.ElephantId) + " drifts";
      SessionEvent_driftCombat clash = e as SessionEvent_driftCombat;
      if (clash != null) return UnitText(state, clash.ElephantId) + " tramples into " + UnitText(state, clash.OccupantId);
      return e.Kind;
    }

    /// <summary>The question that is now open and whom it is addressed to.</summary>
    public void QuestionOpened(Question question, GameState state)
    {
      string text;
      int player;
      if (!Describe(question, state, out text, out player)) return;
      Add("Question for " + PlayerName(state, player) + ": " + text);
    }

    /// <summary>The panel's one-line prompt for an open question; false for an unknown kind.</summary>
    public static bool Describe(Question question, GameState state, out string text, out int player)
    {
      text = null;
      player = -1;
      Question_retreat retreat = question as Question_retreat;
      if (retreat != null) { player = retreat.Player; text = "retreat " + UnitText(state, retreat.UnitId) + " (" + retreat.Options.Count + " hexes)"; return true; }
      Question_pushTarget push = question as Question_pushTarget;
      if (push != null) { player = push.Player; text = "choose which unit " + UnitText(state, push.UnitId) + " pushes"; return true; }
      Question_advance advance = question as Question_advance;
      if (advance != null) { player = advance.Player; text = "advance into " + At(advance.VacatedHex) + "?"; return true; }
      Question_exchangeSacrifice sacrifice = question as Question_exchangeSacrifice;
      if (sacrifice != null) { player = sacrifice.Player; text = "sacrifice at least " + sacrifice.RequiredForce + " force"; return true; }
      return false;
    }

    /// <summary>The chosen answer, in words, from the listed action itself.</summary>
    public static string AnswerText(SessionAction action, GameState state)
    {
      SessionAction_answerRetreat retreat = action as SessionAction_answerRetreat;
      if (retreat != null) return "retreat to " + At(retreat.Hex);
      SessionAction_answerPushTarget push = action as SessionAction_answerPushTarget;
      if (push != null) return "push " + UnitText(state, push.UnitId);
      SessionAction_answerAdvance advance = action as SessionAction_answerAdvance;
      if (advance != null) return advance.UnitId == null ? "do not advance" : "advance " + UnitText(state, advance.UnitId);
      SessionAction_answerSacrifice sacrifice = action as SessionAction_answerSacrifice;
      if (sacrifice != null) return "sacrifice " + JoinUnits(state, sacrifice.UnitIds);
      return null;
    }

    /// <summary>A refused group attack, worded from the engine's refusal kind (B6).</summary>
    public void Refusal(string json, GameState state)
    {
      string kind = null, message = null, unitId = null;
      try
      {
        JToken error = JObject.Parse(json)["error"];
        if (error != null)
        {
          kind = (string)error["kind"];
          message = (string)error["message"];
        }
      }
      catch (Newtonsoft.Json.JsonException) { }
      unitId = UnitIdFromMessage(message);
      string unit = unitId == null ? "" : " (" + UnitText(state, unitId) + ")";
      Add("Attack refused: " + RefusalText(kind, message) + unit);
    }

    /// <summary>The engine's message ends "...: kind unitId"; the id, when there is one.</summary>
    private static string UnitIdFromMessage(string message)
    {
      if (message == null) return null;
      string[] parts = message.Split(' ');
      return parts.Length >= 4 ? parts[parts.Length - 1] : null;
    }

    public static string RefusalText(string kind, string message)
    {
      switch (kind)
      {
        case "notCombatPhase": return "it is not the combat phase";
        case "emptyGroup": return "choose at least one attacker and one defender";
        case "duplicateUnit": return "a unit is chosen twice";
        case "unknownUnit": return "a chosen unit is not in play";
        case "notActivePlayers": return "an attacker is not the active player's";
        case "navalAttacker": return "a ship cannot attack by land attack";
        case "alreadyAttacked": return "an attacker has already attacked this phase";
        case "notEnemy": return "a defender is the active player's own";
        case "singleDefenderOnly": return "only one defender may be attacked in this combat mode";
        case "cavalryVsPhalanx": return "cavalry may not attack a phalanx";
        case "defenderUnreachable": return "a defender is out of reach of the attackers";
        case "attackerUnreachable": return "an attacker cannot reach any chosen defender";
        default: return message ?? "the engine refused the group";
      }
    }

    /// <summary>The result of a finished game, from <c>winnerIds</c> as the engine defines it (B10).</summary>
    public static string GameOverText(GameState state)
    {
      List<int> winners = state.WinnerIds ?? new List<int>();
      if (winners.Count == 1) return PlayerName(state, winners[0]) + " wins";
      if (winners.Count == 0) return "Nobody is left";
      List<string> names = new List<string>();
      foreach (int w in winners) names.Add(PlayerName(state, w));
      return "Draw between " + string.Join(", ", names);
    }
  }
}
