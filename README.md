# EDGY X1 / Rooftop — Alpha 0.3.0

Browser FPS 1v1, no accounts. Rooftop is the only map during development. Three.js 0.160.0 (CDN), Node HTTP authoritative simulation, no database.

## Run
Node.js 18+. Run `npm start` in the repository and open http://localhost:3000. Create a room, explore the rooftop or share its six-character ID. A second player starts the match. Two PCs can use the host's LAN IP and port 3000 (firewall permitting). For internet multiplayer deploy the Node server to a public HTTPS host supporting persistent Node processes. The frontend may also be served by GitHub Pages; set the multiplayer URL in its connection settings. GitHub Pages alone cannot run Node. No external accounts or Supabase needed.

## Controls
WASD, mouse aim, left click, R reload, Shift slow walk, Escape release pointer. Desktop mouse/keyboard. First to seven rounds, 60s round timer. Higher health wins on timeout, equal health draws. Both players must request rematch. The browser requests server snapshots about 20 times/sec; server ticks ~30 Hz. No prediction/lag compensation or production anti-cheat yet. Original procedural assets, no CS assets. Internet access required to load Three.js. 

`npm test` checks map symmetry, connected walkable area, spawn positions, basic sight lines, lobby, warmup, movement, token isolation, and static serving. Browser graphics and remote multiplayer still require manual testing.

## HD visuals
Original procedural 512px surface textures and bump maps, anisotropic filtering, procedural sky/environment lighting, more detailed character and first-person weapon meshes, animated legs and magazine, static instancing, and graphics profiles (Performance / Balanced / HD / Ultra HD). Select a profile in the lobby; it applies upon entering the map. FPS is displayed during play. Browser visual quality and frame rates depend on the GPU and still require hands-on verification.
