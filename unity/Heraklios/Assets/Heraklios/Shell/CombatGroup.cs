using System.Collections.Generic;

namespace Heraklios.Shell
{
  /// <summary>
  /// The land attack being built (§93, B6): the attackers and defenders the player
  /// has clicked. Presentation state only. It decides nothing: which own units may
  /// join is the engine's call at "Attack", and the defenders that may be clicked
  /// are exactly the ids the engine's <c>attackTargets</c> returned (<see cref="Eligible"/>).
  /// </summary>
  public sealed class CombatGroup
  {
    private readonly List<string> attackers = new List<string>();
    private readonly List<string> defenders = new List<string>();
    private readonly HashSet<string> eligible = new HashSet<string>();

    public IList<string> Attackers { get { return attackers; } }
    public IList<string> Defenders { get { return defenders; } }
    public ISet<string> Eligible { get { return eligible; } }

    /// <summary>Adds or removes an attacker. Every attacker change clears the chosen defenders and the eligible set (the shell then asks the engine for the new one).</summary>
    public void ToggleAttacker(string id)
    {
      if (!attackers.Remove(id)) attackers.Add(id);
      defenders.Clear();
      eligible.Clear();
    }

    public void ToggleDefender(string id)
    {
      if (!defenders.Remove(id)) defenders.Add(id);
    }

    public void SetEligible(IEnumerable<string> ids)
    {
      eligible.Clear();
      if (ids == null) return;
      foreach (string id in ids) eligible.Add(id);
    }

    public void Clear()
    {
      attackers.Clear();
      defenders.Clear();
      eligible.Clear();
    }
  }
}
