using System.Collections.Generic;
using UnityEngine;
using Heraklios.Host;
using Heraklios.Host.Dto;

namespace Heraklios.Shell
{
  /// <summary>
  /// The slot list, the saving and the loading (§93, B12-B16). The files are
  /// <see cref="SaveSlots"/>' business and the text is the engine's: a slot holds
  /// <c>save()</c> verbatim, and each filled slot is read through <c>describeSave</c>
  /// (validated by <c>parseSavedGame</c>), never parsed here.
  /// </summary>
  public sealed partial class ShellBoard
  {
    private bool slotsOpen;
    private bool slotsForSave;
    private List<SlotFile> slotFiles = new List<SlotFile>();
    private SaveSummaryJson[] slotSummaries = new SaveSummaryJson[0];
    private string[] slotErrors = new string[0];

    private void OpenSlots(bool forSave)
    {
      if (slots == null || Busy) return;
      slotsOpen = true;
      slotsForSave = forSave;
      slotFiles = slots.List();
      slotSummaries = new SaveSummaryJson[slotFiles.Count];
      slotErrors = new string[slotFiles.Count];
      for (int i = 0; i < slotFiles.Count; i++)
      {
        SlotFile file = slotFiles[i];
        if (file.ReadError != null) slotErrors[i] = file.ReadError;
        else if (file.Exists) SendFor("describe:" + i, "describeSave", file.Text);
      }
    }

    /// <summary>A <c>describeSave</c> answer, matched to its row by the request's purpose (B14).</summary>
    private void Described(string purpose, SaveSummaryJson summary, string failure)
    {
      int index;
      if (purpose == null || !purpose.StartsWith("describe:", System.StringComparison.Ordinal) ||
          !int.TryParse(purpose.Substring("describe:".Length), out index) || index < 0 || index >= slotSummaries.Length) return;
      slotSummaries[index] = summary;
      slotErrors[index] = failure;
    }

    private void DrawSlots()
    {
      GUILayout.Label(slotsForSave ? "Save to a slot" : "Load a slot");
      GUILayout.Label("Folder: " + (slots == null ? "?" : slots.Folder));
      for (int i = 0; i < slotFiles.Count; i++) DrawSlotRow(i);
      if (GUILayout.Button("Back")) Defer(() => slotsOpen = false);
    }

    private void DrawSlotRow(int i)
    {
      SlotFile file = slotFiles[i];
      SaveSummaryJson summary = slotSummaries[i];
      string text;
      if (!file.Exists && slotErrors[i] == null) text = "(empty)";
      else if (slotErrors[i] != null) text = "unusable: " + slotErrors[i];
      else if (summary == null) text = "reading...";
      else text = "turn " + summary.TurnNumber + ", " + summary.ActivePlayerName + ", " + summary.Phase + ", " + summary.SavedAt;
      GUILayout.BeginHorizontal();
      GUILayout.Label(SaveSlots.LabelOf(file.Slot) + ": " + text, GUILayout.Width(PanelWidth - 120));
      if (slotsForSave)
      {
        GUI.enabled = !Busy && question == null && file.Slot != 0;
        if (GUILayout.Button("Save here")) Defer(() => SaveTo(file.Slot));
      }
      else
      {
        GUI.enabled = !Busy && summary != null && slotErrors[i] == null;
        if (GUILayout.Button("Load")) Defer(() => LoadFrom(file.Slot));
      }
      GUI.enabled = true;
      GUILayout.EndHorizontal();
    }

    private void SaveTo(int slot)
    {
      slotsOpen = false;
      SendFor("slot:" + slot, "save");
    }

    /// <summary>The engine's save text arrived; write it to the slot it was asked for (the file name is the purpose).</summary>
    private void Saved(string purpose, string text)
    {
      int slot = 0;
      bool auto = purpose == "autosave";
      if (!auto && (purpose == null || !purpose.StartsWith("slot:", System.StringComparison.Ordinal) ||
                    !int.TryParse(purpose.Substring("slot:".Length), out slot))) return;
      string failure = slots.Write(slot, text);
      if (failure != null) log.Add((auto ? "Autosave" : "Save") + " failed: " + failure);
      else log.Add(auto ? "Autosaved." : "Saved to " + SaveSlots.LabelOf(slot).ToLowerInvariant() + ".");
    }

    private void LoadFrom(int slot)
    {
      string text;
      string failure = slots.Read(slot, out text);
      if (failure != null || text == null)
      {
        log.Add("Load failed: " + (failure ?? "the file is gone"));
        return;
      }
      slotsOpen = false;
      demoRunning = false;
      // I2 (spec): a save stores no rng state, so a load gets a fresh seed, logged by GameStarted.
      pendingSeed = RandomSeed();
      pendingLoadLabel = SaveSlots.LabelOf(slot).ToLowerInvariant();
      SendFor("load", "load", text, pendingSeed);
    }
  }
}
