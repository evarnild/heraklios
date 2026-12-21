using System;
using System.Collections.Generic;
using System.IO;
using System.Text;

namespace Heraklios.Host
{
  /// <summary>One file in the saves folder, as listed: whether it exists and the text it holds.</summary>
  public sealed class SlotFile
  {
    /// <summary>1 to 6 for the manual slots; 0 for the autosave.</summary>
    public int Slot;
    public string FileName;
    public bool Exists;
    public string Text;
    public string ReadError;
  }

  /// <summary>
  /// The save files (§93, B12): six slots and an autosave under
  /// <c>&lt;root&gt;/saves</c>, named as the web game's save API names them
  /// (<c>slot-1.json</c> to <c>slot-6.json</c>, <c>autosave.json</c>), each holding the
  /// engine's <c>save()</c> text verbatim. File input and output only: it never
  /// reads a save's content. Failures come back as values, never thrown.
  /// </summary>
  public sealed class SaveSlots
  {
    public const int SlotCount = 6;

    private readonly string folder;

    public SaveSlots(string root)
    {
      folder = Path.Combine(root, "saves");
    }

    public string Folder { get { return folder; } }

    public static string FileNameOf(int slot)
    {
      return slot == 0 ? "autosave.json" : "slot-" + slot + ".json";
    }

    public static string LabelOf(int slot)
    {
      return slot == 0 ? "Autosave" : "Slot " + slot;
    }

    private static bool Valid(int slot) { return slot >= 0 && slot <= SlotCount; }

    /// <summary>Slots 1-6 then the autosave.</summary>
    public List<SlotFile> List()
    {
      List<SlotFile> files = new List<SlotFile>();
      for (int slot = 1; slot <= SlotCount; slot++) files.Add(Describe(slot));
      files.Add(Describe(0));
      return files;
    }

    private SlotFile Describe(int slot)
    {
      SlotFile file = new SlotFile { Slot = slot, FileName = FileNameOf(slot) };
      string text;
      string error = Read(slot, out text);
      file.Text = text;
      file.Exists = error == null && text != null;
      file.ReadError = error;
      return file;
    }

    /// <summary>Reads a slot. Null error and null text mean the file does not exist.</summary>
    public string Read(int slot, out string text)
    {
      text = null;
      if (!Valid(slot)) return "no such slot " + slot;
      string path = Path.Combine(folder, FileNameOf(slot));
      try
      {
        if (!File.Exists(path)) return null;
        text = File.ReadAllText(path, Encoding.UTF8);
        return null;
      }
      catch (Exception e)
      {
        return "cannot read " + FileNameOf(slot) + ": " + e.Message;
      }
    }

    /// <summary>Writes through a temporary file, then replaces; returns null, or why it failed.</summary>
    public string Write(int slot, string text)
    {
      if (!Valid(slot)) return "no such slot " + slot;
      string path = Path.Combine(folder, FileNameOf(slot));
      string temp = path + ".tmp";
      try
      {
        Directory.CreateDirectory(folder);
        File.WriteAllText(temp, text, new UTF8Encoding(false));
        if (File.Exists(path)) File.Replace(temp, path, null);
        else File.Move(temp, path);
        return null;
      }
      catch (Exception e)
      {
        try { if (File.Exists(temp)) File.Delete(temp); } catch (Exception) { }
        return "cannot write " + FileNameOf(slot) + ": " + e.Message;
      }
    }
  }
}
