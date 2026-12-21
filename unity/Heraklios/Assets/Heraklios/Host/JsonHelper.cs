using System.Collections.Generic;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;

namespace Heraklios.Host
{
  /// <summary>
  /// Reads engine JSON into the generated DTOs. There is no write path for DTOs or
  /// actions (B9). The one thing C# writes is <see cref="StringArray"/>: a JSON
  /// array of unit ids the engine handed out, for the facade's group calls (§93).
  /// </summary>
  public static class JsonHelper
  {
    public static T Read<T>(string json) where T : class
    {
      return JsonConvert.DeserializeObject<T>(json);
    }

    /// <summary>A JSON array of strings (escaped by the JSON library, never concatenated).</summary>
    public static string StringArray(IEnumerable<string> values)
    {
      JArray array = new JArray();
      foreach (string value in values) array.Add(new JValue(value));
      return array.ToString(Formatting.None);
    }
  }
}
