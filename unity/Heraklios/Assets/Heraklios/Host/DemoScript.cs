using System.Collections.Generic;
using System.IO;
using Heraklios.Host.Dto;
using Newtonsoft.Json.Linq;

namespace Heraklios.Host
{
  public sealed class DemoStep
  {
    public int Index;
    public string Expect;
  }

  /// <summary>
  /// The scripted demo (§85, B16), read from demo.json: a seed, the config as raw
  /// JSON text, and steps of (index, expected description). The choices are the
  /// file's; no rule or choice lives here. A step is applied through
  /// <c>applyLegal(listingId, index)</c> after the listed description at that
  /// index has been checked against the recorded one.
  /// </summary>
  public sealed class DemoScript
  {
    public const string OutOfDate = "demo is out of date: run `npm run unity:bundle`";

    public int Seed;
    public string ConfigJson;
    public List<DemoStep> Steps = new List<DemoStep>();

    public static DemoScript Load(string path)
    {
      JObject root = JObject.Parse(File.ReadAllText(path));
      DemoScript demo = new DemoScript();
      demo.Seed = (int)root["seed"];
      // The config goes back to the engine as the text it came as; it is not a DTO and not an action.
      demo.ConfigJson = root["config"].ToString(Newtonsoft.Json.Formatting.None);
      foreach (JToken step in (JArray)root["steps"])
      {
        demo.Steps.Add(new DemoStep { Index = (int)step["index"], Expect = (string)step["expect"] });
      }
      return demo;
    }

    /// <summary>Null when the listing offers the recorded description at the recorded index.</summary>
    public static string Mismatch(DemoStep step, LegalListing listing)
    {
      if (step.Index < 0 || step.Index >= listing.Descriptions.Count) return OutOfDate;
      return listing.Descriptions[step.Index] == step.Expect ? null : OutOfDate;
    }
  }
}
