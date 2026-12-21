using System.Collections.Generic;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;

namespace Heraklios.Host
{
  /// <summary>
  /// Writes the setup panel's choices onto the engine's own config text (§93, B2).
  /// It edits the JSON as a tree and never goes through the <c>HostConfig</c> DTO,
  /// so every field the engine wrote survives (a DTO round trip would write
  /// <c>null</c> for absent fields, and an empty <c>placements</c> would deploy
  /// nothing). It writes only each seat's <c>name</c> and the four host options;
  /// it builds no action and no rule.
  /// </summary>
  public static class ConfigEdit
  {
    /// <summary>
    /// Returns <paramref name="configJson"/> with the names and options set. A null
    /// <paramref name="roundLimit"/> is "off" (written as JSON null, the engine's own off).
    /// </summary>
    public static string Apply(string configJson, IList<string> names, string combatMode, bool randomizedTurnOrder, bool allowSwaps, int? roundLimit)
    {
      JObject config = JObject.Parse(configJson);
      JArray players = (JArray)config["players"];
      for (int i = 0; i < players.Count; i++)
      {
        string name = i < names.Count ? names[i] : null;
        players[i]["name"] = string.IsNullOrWhiteSpace(name) ? "Player " + (i + 1) : name.Trim();
      }
      JObject options = new JObject();
      options["combatMode"] = combatMode;
      options["randomizedTurnOrder"] = randomizedTurnOrder;
      options["allowSwaps"] = allowSwaps;
      options["roundLimit"] = roundLimit.HasValue ? new JValue(roundLimit.Value) : JValue.CreateNull();
      config["options"] = options;
      return config.ToString(Formatting.None);
    }
  }
}
