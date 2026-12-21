# Character .glb swap folder

Drop a real character model here as `<character-id>.glb` (for example
`elias.glb`, `isabella.glb`, `daniel.glb`).

The character manager sees the file through Vite `import.meta.glob`, loads it
with GLTFLoader, and replaces the stand-in figure in the same slot. It keeps
the character id, position, facing and the clip names `Idle_Loop`,
`Walk_Loop` and `Idle_Talking_Loop`.

An optional `<character-id>_animations.glb` can provide clips from a separate
source rig. The manager retargets `Idle_Loop`, `Walk_Loop` and
`Idle_Talking_Loop`, plus `Interact` and `PickUp_Table`, onto the character
skeleton at load time while preserving those names.

If a file is missing or fails to load, the stand-in stays and a warning is
logged. No crash.
