# Super Kiro World 🎮

A retro-style 2D platformer game built with vanilla JavaScript and HTML5 Canvas. Navigate through a gothic castle landscape, collect fruits, and reach the finish line!

![Game Preview](kiro-logo.png)

## Features

- **Classic Platformer Mechanics** - Jump, run, and navigate moving platforms
- **Dynamic Collectibles** - Six different fruit types with varying point values (50-200 points)
- **Particle Effects** - Sparkles on collection and confetti for new high scores
- **Moving Platforms** - Vertical oscillating platforms add challenge
- **Gothic Aesthetic** - Dark castle background with purple accents
- **Persistent High Scores** - Your best score is saved locally
- **Smooth Animations** - 60 FPS gameplay with animated character legs
- **Lives System** - Three lives to complete the level

## How to Play

### Controls
- **Arrow Keys** or **WASD** - Move left/right and jump
- **Spacebar** - Jump
- **R** - Restart game (when game over or won)

### Objective
Navigate from left to right, collecting fruits along the way. Avoid falling off platforms! Reach the green finish line to win.

### Scoring
- 🍎 Apple: 50 points
- 🍊 Orange: 75 points  
- 🍓 Strawberry: 100 points
- 🍌 Banana: 125 points
- 🥝 Kiwi: 150 points
- 🍇 Grape: 200 points

## Getting Started

### Prerequisites
- A modern web browser (Chrome, Firefox, Safari, or Edge)
- No installation or build tools required!

### Running the Game

1. Clone this repository:
```bash
git clone https://github.com/thomasmit/my-retro-game.git
cd my-retro-game
```

2. Open the game:
```bash
# Option 1: Open directly in browser
open game-application/index.html

# Option 2: Use a simple HTTP server (recommended)
python -m http.server 8000
# Then visit http://localhost:8000/game-application/
```

3. Start playing!

## Project Structure

```
my-retro-game/
├── game-application/
│   ├── index.html          # Game entry point
│   ├── game.js             # Core game logic
│   └── kiro-logo.png       # Player sprite
├── .kiro/                  # Kiro IDE configuration
│   └── steering/           # AI assistant guidelines
└── README.md
```

## Technical Details

### Built With
- **Vanilla JavaScript (ES6+)** - No frameworks or dependencies
- **HTML5 Canvas API** - 2D rendering
- **LocalStorage API** - High score persistence

### Game Architecture
- Object-oriented design with entity objects
- Physics simulation (gravity, velocity, collision detection)
- AABB collision detection system
- Camera system for side-scrolling
- Particle system for visual effects
- Event-driven input handling

### Performance
- 60 FPS target using `requestAnimationFrame`
- Efficient rendering with canvas transformations
- Minimal DOM manipulation

## Development

This game was created as part of an AWS re:Invent workshop demonstrating game development with AI assistance using Kiro IDE.

### Customization
The game is highly customizable through the configuration object in `game.js`:

```javascript
const config = {
    gravity: 0.5,
    jumpPower: 12,
    playerSpeed: 5,
    friction: 0.8,
    canvasWidth: 800,
    canvasHeight: 600
};
```

### Adding Features
- Modify platform layouts in the `platforms` array
- Add collectibles in the `collectibles` array
- Customize colors using the Kiro brand palette (#790ECB)
- Create new particle effects in the particle system

## Browser Compatibility

- ✅ Chrome 90+
- ✅ Firefox 88+
- ✅ Safari 14+
- ✅ Edge 90+

## License

This project is open source and available for educational purposes.

## Acknowledgments

- Built with [Kiro IDE](https://kiro.dev)
- Created for AWS re:Invent Workshop
- Kiro logo used as player character sprite

---

**Enjoy the game!** 🎮✨
