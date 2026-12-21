using System;
using System.Collections.Generic;
using Heraklios.Host.Dto;
using UnityEngine;

namespace Heraklios.Shell
{
  /// <summary>
  /// Presentation only (§85, B18): flat-top hex geometry, terrain colours, and the
  /// GL drawing of the board, the units and the highlights. No rule lives here;
  /// the hex maths is the same presentation maths as src/ui/hexRender.ts. The
  /// board's data (terrain, rivers) comes from the engine's board(), never a copy.
  /// </summary>
  public sealed class Highlights
  {
    /// <summary>Where the selected unit may go (yellow).</summary>
    public readonly HashSet<long> Destinations = new HashSet<long>();
    /// <summary>Hexes an open question may be answered at (orange).</summary>
    public readonly HashSet<long> Options = new HashSet<long>();
    /// <summary>The chosen attackers (blue).</summary>
    public readonly HashSet<long> Attackers = new HashSet<long>();
    /// <summary>Enemies the engine says the group may take on (amber).</summary>
    public readonly HashSet<long> Eligible = new HashSet<long>();
    /// <summary>The chosen defenders (red).</summary>
    public readonly HashSet<long> Defenders = new HashSet<long>();
  }

  public sealed class BoardDrawing
  {
    private static readonly float Sqrt3 = Mathf.Sqrt(3f);

    private readonly Dictionary<long, string> terrain = new Dictionary<long, string>();
    private BoardJson board;
    private Material material;
    private float size = 10f;
    private Vector2 origin;

    public bool HasBoard { get { return board != null; } }

    public void SetBoard(BoardJson value)
    {
      board = value;
      terrain.Clear();
      foreach (BoardHex hex in board.Hexes) terrain[Key(hex.Q, hex.R)] = hex.Terrain;
    }

    private static long Key(int q, int r) { return ((long)(q + 1000) << 20) | (long)(r + 1000); }

    public string TerrainAt(int q, int r)
    {
      string t;
      return terrain.TryGetValue(Key(q, r), out t) ? t : null;
    }

    /// <summary>Scales and places the board so every hex fits the rectangle (screen pixels, y down).</summary>
    public void Fit(Rect area)
    {
      if (board == null || board.Hexes.Count == 0) return;
      float minX = float.MaxValue, minY = float.MaxValue, maxX = float.MinValue, maxY = float.MinValue;
      foreach (BoardHex hex in board.Hexes)
      {
        float x = 1.5f * hex.Q;
        float y = Sqrt3 * (hex.R + hex.Q * 0.5f);
        minX = Mathf.Min(minX, x); maxX = Mathf.Max(maxX, x);
        minY = Mathf.Min(minY, y); maxY = Mathf.Max(maxY, y);
      }
      float width = (maxX - minX) + 2f;
      float height = (maxY - minY) + Sqrt3;
      size = Mathf.Max(2f, Mathf.Min(area.width / width, area.height / height));
      origin = new Vector2(area.x + area.width * 0.5f - size * (minX + maxX) * 0.5f, area.y + area.height * 0.5f - size * (minY + maxY) * 0.5f);
    }

    public Vector2 Center(int q, int r)
    {
      return new Vector2(origin.x + size * 1.5f * q, origin.y + size * Sqrt3 * (r + q * 0.5f));
    }

    /// <summary>Pixel (screen, y down) to the hex under it, by cube rounding.</summary>
    public bool HexAt(Vector2 pixel, out int q, out int r)
    {
      float x = (pixel.x - origin.x) / size;
      float y = (pixel.y - origin.y) / size;
      float fq = x * (2f / 3f);
      float fr = (-x / 3f) + (Sqrt3 / 3f) * y;
      float fs = -fq - fr;
      int rq = Mathf.RoundToInt(fq), rr = Mathf.RoundToInt(fr), rs = Mathf.RoundToInt(fs);
      float dq = Mathf.Abs(rq - fq), dr = Mathf.Abs(rr - fr), ds = Mathf.Abs(rs - fs);
      if (dq > dr && dq > ds) rq = -rr - rs;
      else if (dr > ds) rr = -rq - rs;
      q = rq;
      r = rr;
      return terrain.ContainsKey(Key(q, r));
    }

    public static Color TerrainColor(string name)
    {
      switch (name)
      {
        case "plain": return new Color(0.62f, 0.78f, 0.45f);
        case "river-wide": return new Color(0.35f, 0.58f, 0.85f);
        case "steep-flank": return new Color(0.55f, 0.48f, 0.42f);
        case "plateau": return new Color(0.80f, 0.72f, 0.50f);
        case "marsh": return new Color(0.45f, 0.58f, 0.40f);
        case "coast": return new Color(0.90f, 0.85f, 0.65f);
        case "sea": return new Color(0.16f, 0.30f, 0.52f);
        default: return name != null && name.StartsWith("zone-", StringComparison.Ordinal) ? new Color(0.85f, 0.78f, 0.70f) : Color.magenta;
      }
    }

    public static Color OwnerColor(int owner)
    {
      switch (owner)
      {
        case 0: return new Color(0.85f, 0.15f, 0.12f);
        case 1: return new Color(0.95f, 0.95f, 0.92f);
        case 2: return new Color(0.20f, 0.35f, 0.85f);
        default: return new Color(0.95f, 0.80f, 0.15f);
      }
    }

    // ------------------------------------------------------------------ drawing

    /// <summary>Draws the whole board (call from OnGUI on a Repaint event).</summary>
    public void Draw(GameState state, string selectedUnit, Highlights highlights)
    {
      if (board == null) return;
      EnsureMaterial();
      if (material == null) return;
      material.SetPass(0);
      GL.PushMatrix();
      GL.LoadPixelMatrix(0, Screen.width, Screen.height, 0);
      GL.Begin(GL.TRIANGLES);
      foreach (BoardHex hex in board.Hexes) Fill(hex.Q, hex.R, 0.97f, TerrainColor(hex.Terrain));
      if (highlights != null)
      {
        FillAll(highlights.Destinations, 0.8f, new Color(1f, 0.95f, 0.2f, 0.85f));
        FillAll(highlights.Eligible, 0.86f, new Color(1f, 0.69f, 0.13f, 0.9f));
        FillAll(highlights.Options, 0.9f, new Color(1f, 0.5f, 0.1f, 0.95f));
        FillAll(highlights.Attackers, 0.84f, new Color(0.29f, 0.65f, 1f, 0.9f));
        FillAll(highlights.Defenders, 0.88f, new Color(1f, 0.19f, 0.19f, 0.9f));
      }
      if (state != null) DrawUnits(state, selectedUnit);
      GL.End();
      GL.Begin(GL.LINES);
      DrawRivers();
      GL.End();
      GL.PopMatrix();
    }

    private void FillAll(ICollection<long> keys, float scale, Color color)
    {
      foreach (long key in keys) FillKey(key, scale, color);
    }

    public static long KeyOf(int q, int r) { return Key(q, r); }

    private void FillKey(long key, float scale, Color color)
    {
      int q = (int)(key >> 20) - 1000;
      int r = (int)(key & 0xFFFFF) - 1000;
      Fill(q, r, scale, color);
    }

    private void DrawUnits(GameState state, string selectedUnit)
    {
      foreach (Unit unit in state.Units)
      {
        if (unit.Destroyed) continue;
        bool selected = unit.Id == selectedUnit;
        if (selected) Fill(unit.Position.Q, unit.Position.R, 0.72f, new Color(1f, 0.9f, 0f));
        Fill(unit.Position.Q, unit.Position.R, selected ? 0.58f : 0.62f, OwnerColor(unit.Owner));
      }
    }

    private void DrawRivers()
    {
      GL.Color(new Color(0.1f, 0.3f, 0.9f));
      foreach (BoardRiver river in board.Rivers)
      {
        Vector2 a = Center(river.Aq, river.Ar);
        Vector2 b = Center(river.Bq, river.Br);
        Vector2 mid = (a + b) * 0.5f;
        Vector2 along = (b - a).normalized;
        Vector2 perp = new Vector2(-along.y, along.x) * (size * 0.5f);
        GL.Vertex3(mid.x - perp.x, mid.y - perp.y, 0);
        GL.Vertex3(mid.x + perp.x, mid.y + perp.y, 0);
      }
    }

    private void Fill(int q, int r, float scale, Color color)
    {
      Vector2 c = Center(q, r);
      GL.Color(color);
      float radius = size * scale;
      for (int i = 0; i < 6; i++)
      {
        float a0 = Mathf.Deg2Rad * (60f * i);
        float a1 = Mathf.Deg2Rad * (60f * (i + 1));
        GL.Vertex3(c.x, c.y, 0);
        GL.Vertex3(c.x + radius * Mathf.Cos(a0), c.y + radius * Mathf.Sin(a0), 0);
        GL.Vertex3(c.x + radius * Mathf.Cos(a1), c.y + radius * Mathf.Sin(a1), 0);
      }
    }

    private void EnsureMaterial()
    {
      if (material != null) return;
      // Sprites/Default is added to the always-included shaders by the build script (Editor/BuildWindows.cs).
      Shader shader = Shader.Find("Sprites/Default");
      if (shader == null) return;
      material = new Material(shader) { hideFlags = HideFlags.HideAndDontSave };
    }
  }
}
