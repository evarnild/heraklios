namespace Heraklios.Host
{
  /// <summary>
  /// Compares values only (§85, B7); the stamp algorithm lives in Node. The text
  /// matches scripts/unity-stamp-lib.mjs's protocolMismatch.
  /// </summary>
  public static class StampCheck
  {
    /// <summary>Null when the bundle and the generated DTOs share one protocol hash, else the refusal.</summary>
    public static string ProtocolRefusal(string bundleProtocolHash, string dtoProtocolHash)
    {
      if (bundleProtocolHash == dtoProtocolHash) return null;
      return "engine bundle and C# DTOs disagree (bundle protocol " + Short(bundleProtocolHash) + ", DTOs " + Short(dtoProtocolHash) +
        "). Run: npm run unity:dtos, then npm run unity:bundle";
    }

    private static string Short(string hash)
    {
      if (hash == null) return "(none)";
      return hash.Length <= 12 ? hash : hash.Substring(0, 12);
    }
  }
}
