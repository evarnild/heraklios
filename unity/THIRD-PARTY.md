# Third-party components in the Unity shell

`npm run unity:setup` fetches these from NuGet at pinned versions (see
`unity/Restore/Restore.csproj`) and copies the DLLs into
`unity/Heraklios/Assets/Plugins/`, which is gitignored. They are not stored in
the repository.

| Component | Version | Licence |
| --- | --- | --- |
| ClearScript (`Microsoft.ClearScript.V8`, `.Core`, `.V8.ICUData`) | 7.5.1.1 | MIT |
| V8 JavaScript engine, in `ClearScriptV8.win-x64.dll` (`Microsoft.ClearScript.V8.Native.win-x64`) | 7.5.1.1 | BSD-3-Clause |
| Newtonsoft.Json | 13.0.3 | MIT |

The native V8 package carries further components under their own terms: ICU
(Unicode licence), the GNU C Library (LGPL-2.1), zlib, FDLIBM, Strongtalk,
JsonCpp, ProtoBuf and others. Its own `License.txt` lists them in full (about
1,600 lines); `unity:setup` copies it beside the DLLs as
`Assets/Plugins/ClearScriptV8.License.txt`. This note points at that file
rather than reproducing it, and is not a legal review.

The Unity editor and runtime are used under the Unity licence of whoever builds
the project; nothing of Unity is committed beyond the project's own
`Packages/manifest.json`, `ProjectSettings/` and scripts.
