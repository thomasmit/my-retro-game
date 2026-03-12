# Design Document: Game Enhancements

## Overview

This design document outlines the technical approach for enhancing Super Kiro World with improved score persistence and visual effects. The enhancements add five major features:

1. **Score Persistence System** - LocalStorage-based game history tracking with high score management
2. **Trail Particle Effects** - Dynamic particle trails following player movement
3. **Collision Explosion Effects** - Visual feedback for platform collisions
4. **Proximity Sparkle Effects** - Rewarding visual effects when navigating near obstacles
5. **Player Jump Animation** - Summersault rotation during jump arcs

These enhancements integrate with the existing game architecture, extending the current particle system and adding new animation capabilities while maintaining the 60 FPS performance target.

## Architecture

### High-Level Component Structure

```
Game System
├── Score Manager (new)
│   ├── LocalStorage Interface
│   ├── Score Validation
│   └── High Score Tracking
├── Enhanced Particle System (extended)
│   ├── Trail Particle Generator (new)
│   ├── Explosion Particle Generator (new)
│   ├── Proximity Detection (new)
│   ├── Existing Sparkle System
│   └── Existing Confetti System
└── Animation System (new)
    ├── Rotation Controller
    ├── Facing Direction Tracker
    └── Jump Arc Synchronizer
```

### Integration Points

The enhancements integrate with existing game code at these key points:

1. **Game Loop** (`gameLoop()`) - Add trail particle generation and animation updates
2. **Player Update** (`updatePlayer()`) - Integrate rotation animation and collision detection hooks
3. **Collision Detection** - Add explosion effect triggers
4. **Score System** (`checkCollectibles()`) - Integrate score persistence and confetti triggers
5. **Particle System** - Extend existing `particles` and `confetti` arrays with new particle types

### Data Flow

```
Player Movement → Trail Particle Generator → Particle Array → Render
Player Collision → Explosion Generator → Particle Array → Render
Player Proximity → Sparkle Generator → Particle Array → Render
Score Change → Score Manager → LocalStorage
Score > High Score → Confetti Generator → Particle Array → Render
Jump Input → Animation System → Player Rotation → Render
```

## Components and Interfaces

### 1. Score Manager

**Purpose**: Manage game score persistence using browser LocalStorage API.

**Data Structure**:
```javascript
// LocalStorage key-value pairs
{
  "kiroWorldHighScore": "1500",           // High score as string
  "kiroWorldGameHistory": "[...]"         // JSON array of game sessions
}

// Game session object structure
{
  score: number,
  timestamp: number,
  lives: number,
  completed: boolean
}
```

**Interface**:
```javascript
const ScoreManager = {
  // Save current session score
  saveSession(score, lives, completed) { },
  
  // Load high score from storage
  loadHighScore() { },
  
  // Update high score if current score exceeds it
  updateHighScore(currentScore) { },
  
  // Get game history
  getGameHistory() { },
  
  // Validate score data
  isValidScore(score) { }
}
```

**Implementation Notes**:
- Use `localStorage.getItem()` and `localStorage.setItem()` for persistence
- Validate JSON parsing with try-catch blocks
- Store scores as strings to ensure compatibility
- Maintain backward compatibility with existing `loadHighScore()` and `saveHighScore()` functions
- Add game history as optional enhancement without breaking existing functionality

### 2. Enhanced Particle System

**Purpose**: Extend existing particle system with trail, explosion, and proximity-based effects.

**New Particle Types**:

```javascript
// Trail Particle - follows player movement
class TrailParticle extends Particle {
  constructor(x, y) {
    super(x, y, '#790ECB');  // Kiro purple
    this.maxLife = 1.0;       // 1 second lifetime
    this.decay = 0.016;       // ~60 frames at 60 FPS
  }
}

// Explosion Particle - radiates from collision point
class ExplosionParticle extends Particle {
  constructor(x, y, angle) {
    super(x, y, '#FF6600');
    this.maxLife = 0.8;       // 0.8 second lifetime
    this.velocity = 50 + Math.random() * 150;  // 50-200 px/s
    this.angle = angle;
    this.vx = Math.cos(angle) * this.velocity / 60;  // Per-frame velocity
    this.vy = Math.sin(angle) * this.velocity / 60;
  }
}
```

**Proximity Detection**:
```javascript
const ProximityTracker = {
  triggeredObstacles: new Set(),  // Track which obstacles triggered sparkles
  
  checkProximity(player, obstacles) {
    obstacles.forEach(obstacle => {
      const distance = calculateDistance(player, obstacle);
      const obstacleId = `${obstacle.x},${obstacle.y}`;
      
      if (distance < 30 && !this.triggeredObstacles.has(obstacleId)) {
        createSparkles(player.x, player.y, '#790ECB');
        this.triggeredObstacles.add(obstacleId);
      }
      
      if (distance > 50) {
        this.triggeredObstacles.delete(obstacleId);
      }
    });
  }
}
```

**Trail Generation**:
```javascript
let lastTrailTime = 0;
const TRAIL_INTERVAL = 50 + Math.random() * 50;  // 50-100ms

function generateTrailParticles(player, timestamp) {
  if (timestamp - lastTrailTime > TRAIL_INTERVAL) {
    if (player.velocityX !== 0 || player.velocityY !== 0) {
      particles.push(new TrailParticle(
        player.x + player.width / 2,
        player.y + player.height / 2
      ));
      lastTrailTime = timestamp;
    }
  }
}
```

**Explosion Generation**:
```javascript
function createExplosion(x, y) {
  const particleCount = 8 + Math.floor(Math.random() * 8);  // 8-15 particles
  
  for (let i = 0; i < particleCount; i++) {
    const angle = (i / particleCount) * Math.PI * 2;
    particles.push(new ExplosionParticle(x, y, angle));
  }
}
```

**Integration with Existing System**:
- Extend existing `Particle` base class for consistency
- Use existing `particles` array for trail and explosion particles
- Leverage existing `updateParticles()` function for lifecycle management
- Modify existing `createSparkles()` to accept particle count parameter (3-6 for proximity sparkles)
- Update existing confetti system to use brand palette colors and enforce 30-50 piece count

### 3. Animation System

**Purpose**: Manage player sprite rotation during jumps with smooth 60 FPS animation.

**State Tracking**:
```javascript
const AnimationState = {
  rotation: 0,              // Current rotation in radians
  facingDirection: 1,       // 1 for right, -1 for left
  isJumping: false,
  jumpStartTime: 0,
  jumpDuration: 0,
  rotationSpeed: 0          // Radians per frame
}
```

**Rotation Controller**:
```javascript
function updatePlayerRotation(player, deltaTime) {
  // Track facing direction from movement
  if (player.velocityX > 0) {
    AnimationState.facingDirection = 1;
  } else if (player.velocityX < 0) {
    AnimationState.facingDirection = -1;
  }
  
  // Start rotation on jump
  if (!player.isOnGround && !AnimationState.isJumping) {
    AnimationState.isJumping = true;
    AnimationState.jumpStartTime = Date.now();
    
    // Calculate jump duration based on jump power and gravity
    // Time to peak: jumpPower / gravity
    // Total jump time: 2 * (jumpPower / gravity)
    AnimationState.jumpDuration = 2 * (config.jumpPower / config.gravity) * (1000 / 60);
    
    // Calculate rotation speed for 360 degrees over jump duration
    AnimationState.rotationSpeed = (Math.PI * 2) / AnimationState.jumpDuration;
    AnimationState.rotationSpeed *= AnimationState.facingDirection;
  }
  
  // Update rotation during jump
  if (AnimationState.isJumping) {
    AnimationState.rotation += AnimationState.rotationSpeed;
    
    // Clamp rotation to 360 degrees
    if (Math.abs(AnimationState.rotation) >= Math.PI * 2) {
      AnimationState.rotation = 0;
    }
  }
  
  // Reset on landing
  if (player.isOnGround && AnimationState.isJumping) {
    AnimationState.isJumping = false;
    AnimationState.rotation = 0;
  }
}
```

**Rendering Integration**:
```javascript
function renderPlayerWithRotation(ctx, player) {
  ctx.save();
  
  // Translate to player center
  const centerX = player.x + player.width / 2;
  const centerY = player.y + player.height / 2;
  ctx.translate(centerX, centerY);
  
  // Apply rotation
  ctx.rotate(AnimationState.rotation);
  
  // Draw player sprite centered
  ctx.drawImage(
    player.image,
    -player.width / 2,
    -player.height / 2,
    player.width,
    player.height
  );
  
  ctx.restore();
}
```

## Data Models

### LocalStorage Schema

```javascript
// High Score (existing, maintained for compatibility)
localStorage["kiroWorldHighScore"] = "1500"

// Game History (new)
localStorage["kiroWorldGameHistory"] = JSON.stringify([
  {
    score: 1500,
    timestamp: 1699564800000,
    lives: 2,
    completed: true
  },
  {
    score: 850,
    timestamp: 1699478400000,
    lives: 0,
    completed: false
  }
])
```

### Particle Data Model

```javascript
// Base Particle (existing)
{
  x: number,
  y: number,
  vx: number,
  vy: number,
  life: number,      // 0.0 to 1.0
  decay: number,
  size: number,
  color: string
}

// Trail Particle (extends base)
{
  ...baseParticle,
  maxLife: 1.0,
  type: 'trail'
}

// Explosion Particle (extends base)
{
  ...baseParticle,
  maxLife: 0.8,
  velocity: number,  // 50-200 px/s
  angle: number,
  type: 'explosion'
}
```

### Animation State Model

```javascript
{
  rotation: number,           // Current rotation in radians (0 to 2π)
  facingDirection: number,    // 1 or -1
  isJumping: boolean,
  jumpStartTime: number,      // Timestamp in ms
  jumpDuration: number,       // Duration in frames
  rotationSpeed: number       // Radians per frame
}
```

### Proximity Tracking Model

```javascript
{
  triggeredObstacles: Set<string>,  // Set of "x,y" coordinate strings
  lastCheckTime: number
}
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Score Persistence Round-Trip

*For any* valid score value, saving the score to LocalStorage then loading it back should produce the same score value.

**Validates: Requirements 1.5**

### Property 2: High Score Update Correctness

*For any* game session with score S and existing high score H, after the session ends, the stored high score should equal max(S, H).

**Validates: Requirements 1.2**

### Property 3: Score Data JSON Validity

*For any* score saved to LocalStorage, the stored data should be parseable as valid JSON without errors.

**Validates: Requirements 1.4**

### Property 4: Trail Particle Generation During Movement

*For any* player state where velocity is non-zero (horizontal or vertical movement), trail particles should be created at intervals between 50ms and 100ms.

**Validates: Requirements 2.1, 2.2, 2.3**

### Property 5: Trail Particle Lifecycle

*For any* trail particle, its opacity should decrease over time, and when its age exceeds 1 second, it should be removed from the particle array.

**Validates: Requirements 2.4, 2.5**

### Property 6: Collision Explosion Creation

*For any* player-platform collision (from any direction), an explosion effect should be created at the collision point with between 8 and 15 particles.

**Validates: Requirements 3.1, 3.2, 3.3**

### Property 7: Explosion Particle Velocity Bounds

*For any* explosion particle, its velocity should be between 50 and 200 pixels per second.

**Validates: Requirements 3.4**

### Property 8: Explosion Particle Lifecycle

*For any* explosion particle, when its age exceeds 0.8 seconds, it should be removed from the particle array.

**Validates: Requirements 3.5**

### Property 9: Proximity Sparkle Triggering

*For any* player position within 30 pixels of an obstacle (without collision), sparkle particles should be created with between 3 and 6 particles, and the obstacle should be marked as triggered to prevent duplicates.

**Validates: Requirements 4.1, 4.2, 4.4**

### Property 10: Proximity Trigger Reset

*For any* obstacle that has triggered sparkles, when the player moves more than 50 pixels away, the trigger state for that obstacle should be reset.

**Validates: Requirements 4.5**

### Property 11: Particle Brand Color Compliance

*For any* sparkle or confetti particle created by the system, its color should be from the Kiro brand palette (#790ECB, #9a3ee0, #FF0000, #00FF00, #0000FF, #FFFF00, #FF00FF, #00FFFF, #FFA500).

**Validates: Requirements 4.3, 5.3**

### Property 12: High Score Confetti Triggering

*For any* score change that causes the current score to exceed the high score, a confetti effect should be created with between 30 and 50 pieces, and should only trigger once for that high score threshold.

**Validates: Requirements 5.1, 5.2, 5.5**

### Property 13: Confetti Physics

*For any* confetti piece, it should have gravity applied (positive Y velocity increase) and rotation applied (changing rotation angle) on each update.

**Validates: Requirements 5.4**

### Property 14: Confetti Cleanup

*For any* confetti piece, when its Y position exceeds the canvas height, it should be removed from the confetti array.

**Validates: Requirements 5.6**

### Property 15: Jump Rotation Direction

*For any* player jump, the rotation direction should match the player's movement direction at jump time: forward (positive) rotation when moving right or facing right, backward (negative) rotation when moving left or facing left.

**Validates: Requirements 6.1, 6.2, 6.3**

### Property 16: Jump Rotation Completion

*For any* player jump, the rotation should complete a full 360 degrees (2π radians) before or at the moment the player lands on a platform.

**Validates: Requirements 6.4**

### Property 17: Rotation Speed Synchronization

*For any* player jump, the rotation speed (radians per frame) should equal (2π) / (jump duration in frames) to maintain smooth 60 FPS animation.

**Validates: Requirements 6.5**

### Property 18: Landing Rotation Reset

*For any* player landing on a platform, the sprite rotation should be reset to 0 radians.

**Validates: Requirements 6.6**

### Property 19: Facing Direction Tracking

*For any* horizontal movement input, the facing direction should be updated to match the movement direction (right = 1, left = -1) and persist until the next horizontal movement.

**Validates: Requirements 6.7**

## Error Handling

### LocalStorage Errors

**Scenario**: LocalStorage is unavailable or quota exceeded
- **Detection**: Wrap all `localStorage` calls in try-catch blocks
- **Fallback**: Use in-memory storage for session, log warning to console
- **User Impact**: High scores won't persist between sessions, but game remains playable

```javascript
function safeLocalStorageSet(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (e) {
    console.warn('LocalStorage unavailable:', e);
    // Fall back to in-memory storage
    memoryStorage[key] = value;
    return false;
  }
}
```

### JSON Parsing Errors

**Scenario**: Corrupted data in LocalStorage
- **Detection**: Try-catch around `JSON.parse()`
- **Recovery**: Reset to default values, clear corrupted data
- **User Impact**: Game history lost, but game continues normally

```javascript
function loadGameHistory() {
  try {
    const data = localStorage.getItem('kiroWorldGameHistory');
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error('Failed to parse game history:', e);
    localStorage.removeItem('kiroWorldGameHistory');
    return [];
  }
}
```

### Particle System Performance

**Scenario**: Too many particles causing frame rate drops
- **Detection**: Monitor particle array length
- **Mitigation**: Cap total particles at 500, remove oldest particles first
- **User Impact**: Slight reduction in visual effects during intense moments

```javascript
function updateParticles() {
  // Cap total particles
  const MAX_PARTICLES = 500;
  if (particles.length > MAX_PARTICLES) {
    particles = particles.slice(-MAX_PARTICLES);
  }
  
  particles = particles.filter(p => {
    p.update();
    return p.life > 0;
  });
}
```

### Animation Timing Edge Cases

**Scenario**: Player lands before rotation completes (very short jump)
- **Detection**: Check if `player.isOnGround` becomes true while rotating
- **Recovery**: Immediately complete rotation to 0 or 360 degrees, then reset
- **User Impact**: Slight visual snap, but maintains correct orientation

```javascript
if (player.isOnGround && AnimationState.isJumping) {
  // Complete rotation if close to 360
  if (Math.abs(AnimationState.rotation) > Math.PI * 1.8) {
    AnimationState.rotation = 0;
  }
  AnimationState.isJumping = false;
}
```

### Image Loading Failures

**Scenario**: kiro-logo.png fails to load
- **Detection**: Check `player.image.complete` and `player.image.naturalWidth`
- **Fallback**: Render colored rectangle as existing code does
- **User Impact**: Player appears as purple rectangle instead of logo

## Testing Strategy

### Dual Testing Approach

This feature will use both unit testing and property-based testing to ensure comprehensive coverage:

- **Unit Tests**: Verify specific examples, edge cases, and integration points
- **Property Tests**: Verify universal properties across randomized inputs

### Property-Based Testing Configuration

**Library**: Use `fast-check` for JavaScript property-based testing

**Configuration**:
- Minimum 100 iterations per property test
- Each test tagged with feature name and property reference
- Tag format: `// Feature: game-enhancements, Property {N}: {property text}`

**Example Property Test Structure**:
```javascript
// Feature: game-enhancements, Property 1: Score Persistence Round-Trip
test('score persistence round-trip', () => {
  fc.assert(
    fc.property(
      fc.integer({ min: 0, max: 999999 }),  // Generate random scores
      (score) => {
        ScoreManager.saveSession(score, 3, false);
        const loaded = ScoreManager.loadHighScore();
        return loaded === score;
      }
    ),
    { numRuns: 100 }
  );
});
```

### Unit Testing Focus Areas

1. **LocalStorage Integration**
   - Test save/load with specific score values
   - Test error handling when LocalStorage is unavailable
   - Test JSON parsing error recovery
   - Test backward compatibility with existing high score format

2. **Particle System Integration**
   - Test trail particle creation during specific movement scenarios
   - Test explosion creation on specific collision types
   - Test proximity detection at boundary distances (29px, 30px, 31px)
   - Test particle array cleanup and memory management
   - Test particle count limits (500 max)

3. **Animation System Integration**
   - Test rotation calculation for specific jump scenarios
   - Test facing direction updates with specific input sequences
   - Test rotation reset on landing
   - Test edge case: very short jumps
   - Test edge case: landing mid-rotation

4. **Game Loop Integration**
   - Test that new systems don't break existing gameplay
   - Test frame rate maintains 60 FPS with all effects active
   - Test that game remains playable when effects are disabled

### Property Testing Focus Areas

1. **Score Persistence** (Properties 1-3)
   - Generate random valid scores and verify round-trip
   - Generate random score/high-score pairs and verify update logic
   - Verify all saved data is valid JSON

2. **Trail Particles** (Properties 4-5)
   - Generate random player velocities and verify particle creation
   - Generate random particle ages and verify lifecycle management
   - Verify timing intervals fall within 50-100ms range

3. **Explosion Particles** (Properties 6-8)
   - Generate random collision scenarios and verify explosion creation
   - Verify particle counts fall within 8-15 range
   - Verify velocities fall within 50-200 px/s range
   - Generate random particle ages and verify lifecycle

4. **Proximity Sparkles** (Properties 9-11)
   - Generate random player/obstacle positions and verify proximity detection
   - Verify sparkle counts fall within 3-6 range
   - Verify trigger state management prevents duplicates
   - Verify trigger reset at 50+ pixel distance
   - Verify all particle colors are from brand palette

5. **Confetti Effects** (Properties 12-14)
   - Generate random score changes and verify confetti triggering
   - Verify confetti counts fall within 30-50 range
   - Verify single trigger per high score threshold
   - Verify gravity and rotation are applied
   - Verify cleanup when falling below canvas

6. **Jump Animation** (Properties 15-19)
   - Generate random jump scenarios (left/right/stationary) and verify rotation direction
   - Verify rotation completes 360 degrees before landing
   - Verify rotation speed maintains 60 FPS smoothness
   - Verify rotation resets to 0 on landing
   - Generate random movement sequences and verify facing direction tracking

### Test Data Generators

```javascript
// Generate random player states
const playerStateArbitrary = fc.record({
  x: fc.integer({ min: 0, max: 3000 }),
  y: fc.integer({ min: 0, max: 600 }),
  velocityX: fc.integer({ min: -10, max: 10 }),
  velocityY: fc.integer({ min: -15, max: 15 }),
  isOnGround: fc.boolean()
});

// Generate random scores
const scoreArbitrary = fc.integer({ min: 0, max: 999999 });

// Generate random platform positions
const platformArbitrary = fc.record({
  x: fc.integer({ min: 0, max: 3000 }),
  y: fc.integer({ min: 0, max: 600 }),
  width: fc.integer({ min: 50, max: 400 }),
  height: fc.integer({ min: 20, max: 50 })
});

// Generate random particle ages
const particleAgeArbitrary = fc.float({ min: 0, max: 2.0 });
```

### Integration Testing

1. **End-to-End Game Session**
   - Play through complete game session
   - Verify all effects trigger appropriately
   - Verify score persists after page reload
   - Verify high score updates correctly

2. **Performance Testing**
   - Run game with maximum particle load
   - Verify frame rate stays at or near 60 FPS
   - Verify memory usage remains stable over extended play

3. **Browser Compatibility**
   - Test LocalStorage in different browsers
   - Test Canvas rotation in different browsers
   - Test with LocalStorage disabled
   - Test with cookies disabled

### Test Coverage Goals

- **Unit Test Coverage**: 80%+ of new code
- **Property Test Coverage**: All 19 correctness properties implemented
- **Integration Test Coverage**: All 5 major features tested end-to-end
- **Edge Case Coverage**: All error scenarios tested

