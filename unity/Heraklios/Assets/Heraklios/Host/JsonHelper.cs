using Newtonsoft.Json;

namespace Heraklios.Host
{
  /// <summary>Reads engine JSON into the generated DTOs. There is no write path (B9).</summary>
  public static class JsonHelper
  {
    public static T Read<T>(string json) where T : class
    {
      return JsonConvert.DeserializeObject<T>(json);
    }
  }
}
