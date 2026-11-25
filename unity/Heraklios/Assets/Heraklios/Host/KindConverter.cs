using System;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;

namespace Heraklios.Host.Dto
{
  /// <summary>
  /// Reads a union of shapes by its <c>kind</c> string (§85, B8). The generated
  /// converters name the subclass for each kind; an unknown kind fails loudly.
  /// Writing is refused on purpose: C# never serialises an action back to the
  /// engine (B9) - it hands back a listing id and an index.
  /// </summary>
  public abstract class KindConverter<T> : JsonConverter
  {
    protected abstract Type TypeFor(string kind);

    public override bool CanWrite { get { return true; } }

    public override bool CanConvert(Type objectType) { return objectType == typeof(T); }

    public override object ReadJson(JsonReader reader, Type objectType, object existingValue, JsonSerializer serializer)
    {
      if (reader.TokenType == JsonToken.Null) return null;
      JObject obj = JObject.Load(reader);
      JToken kindToken = obj["kind"];
      string kind = kindToken != null && kindToken.Type == JTokenType.String ? (string)kindToken : null;
      Type target = kind == null ? null : TypeFor(kind);
      if (target == null)
      {
        throw new JsonSerializationException("Unknown " + typeof(T).Name + " kind: " + (kind ?? "(none)"));
      }
      object instance = Activator.CreateInstance(target);
      using (JsonReader sub = obj.CreateReader())
      {
        serializer.Populate(sub, instance);
      }
      return instance;
    }

    public override void WriteJson(JsonWriter writer, object value, JsonSerializer serializer)
    {
      throw new NotSupportedException("DTOs are read-only: apply an action with applyLegal(listingId, index), never by re-serialising it.");
    }
  }
}
