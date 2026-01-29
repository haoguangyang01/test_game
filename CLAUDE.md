# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**看谁跑得快** (Who Runs Faster) is a multiplayer web-based bullet-dodge game with a Python Flask backend and HTML5 Canvas frontend. Players control a square to dodge tracking bullets, with scoring based on survival time.

## Running the Game

### Installation
```bash
pip install -r requirements.txt
# Requires: pygame==2.4.0, flask==2.3.2
```

### Start Web Server
```bash
python fly.py          # or: python app.py
# Server runs at http://localhost:5000
```

### Desktop Versions (Optional)
```bash
python bullet_dodge_game.py    # Desktop dodge game with Pygame
python snake_game.py           # Bonus snake game
```

### Testing
- No automated tests present
- Manual testing: Open browser to http://localhost:5000
- Test multi-player: Use game_data.json which contains sample player data

## Architecture

### Backend (Flask)
- **app.py**: Main Flask server with 3 API routes
  - `POST /api/login` - Register/authenticate user, return player stats
  - `POST /api/submit_score` - Save score, update best_score and play_count
  - `GET /api/ranking` - Return top players sorted by best_score
  - `GET /` - Serve templates/index.html

- **Data Persistence**: JSON file-based storage (game_data.json)
  ```json
  {
    "players": {
      "username": {
        "best_score": 33,
        "last_score": 12,
        "play_count": 26,
        "created_at": "2026-01-27T19:33:51.179703"
      }
    }
  }
  ```

### Frontend (Canvas + Vanilla JS)
- **templates/index.html**: Single-page app with all UI screens (login, tutorial, game, ranking)
- **static/game.js**: 644 lines of game logic with 60fps requestAnimationFrame loop
- **static/style.css**: Dark theme responsive styling

### Game Mechanics (static/game.js)

**Core Loop**: gameState object manages all game state:
- `player`: Position and movement (speed: 7px/frame)
- `bullets`: Dynamic array (max 70 bullets) with collision detection
- `difficulty`: 8-level progression system

**Difficulty Curve** (game.js:291-303):
- 0-5s: Fixed at level 1
- 5-20s: Linear increase (~0.53 per second) to level 8
- 20s+: Fixed at level 8

**Bullet Behavior** (game.js:388-399):
- Spawn from screen edges
- Mixed movement: tracking (0.015) + inertia (0.985)
- Self-acceleration: `speed = baseSpeed * (1 + lifeTime/200)`
- Auto-merge on collision to maintain 70-bullet cap

**Controls**:
- WASD or Arrow keys: Move player
- Enter: Pause/continue (context-aware)
- Esc: Return to login screen

### Screens Flow
1. Login → Enter nickname (no password)
2. Tutorial → Shows on first play only (checked via play_count)
3. Game Loop → 60fps survival gameplay
4. Game Over → Submit score to backend, display stats
5. Ranking → Live leaderboard sorted by best_score

## Key Implementation Details

- **Scoring**: Score = survival time in seconds
- **Tutorial check**: Shows only if `play_count === 0`
- **Username persistence**: Stored in localStorage so browser remembers last login
- **Special username logic**: "人在北京" has capped play_count (in app.py)
- **Bullet cap**: Strict 70-bullet limit enforced by auto-merge collision logic
- **Network access**: Run on same network using `http://<your-ip>:5000`

## File Structure

```
test_game/
├── app.py                      # Flask server with API routes
├── fly.py                      # Entry point wrapper
├── bullet_dodge_game.py        # Desktop Pygame version
├── snake_game.py               # Bonus snake game
├── requirements.txt            # Dependencies
├── game_data.json              # Player data (created at runtime)
├── templates/
│   └── index.html              # Single-page web UI
└── static/
    ├── game.js                 # Client-side game logic
    └── style.css               # Styling
```

## Documentation

All documentation is in Chinese (Simplified):
- README.md: Complete game rules, mechanics, strategies
- WEB_GAME_README.md: Web version setup and features
- BULLET_DODGE_README.md: Desktop pygame version guide
