# Implementation Plan: Game Enhancements

## Overview

This plan implements five major enhancements to Super Kiro World: score persistence with game history tracking, trail particle effects during movement, explosion effects on collisions, sparkle effects when passing near obstacles, and summersault animation during jumps. All enhancements integrate with the existing vanilla JavaScript codebase and maintain 60 FPS performance.

## Tasks

- [x] 1. Implement Score Persistence System
  - [x] 1.1 Create ScoreManager object with LocalStorage integration
    - Add ScoreManager object with methods: saveSession, loadHighScore, updateHighScore, getGameHistory, isValidScore
    - Implement try-catch error handling for LocalStorage operations
    - Add fallback to in-memory storage when LocalStorage unavailable
    - Maintain backward compatibility with existing loadHighScore() and saveHighScore() functions
    - _Requirements: 1.1, 1.2, 1.3, 1.4_
  
  - [ ]* 1.2 Write property test for score persistence round-trip
    - **Property 1: Score Persistence Round-Trip**
    - **Validates: Requirements 1.5**
  
  - [ ]* 1.3 Write property test for high score update correctness
    - **Property 2: High Score Update Correctness**
    - **Validates: Requirements 1.2**
  
  - [ ]* 1.4 Write property test for JSON validity
    - **Property 3: Score Data JSON Validity**
    - **Validates: Requirements 1.4**
  
  - [x] 1.5 Integrate ScoreManager with game over and win conditions
    - Call ScoreManager.saveSession() in loseLife() when lives reach 0
    - Call ScoreManager.saveSession() when player reaches finish line
    - Update high score display on game load
    - _Requirements: 1.1, 1.2, 1.3_

- [x] 2. Implement Trail Particle Effects
  - [x] 2.1 Create TrailParticle class extending Particle
    - Extend existing Particle class with maxLife property (1.0 seconds)
    - Set decay rate to 0.016 for 60 FPS lifecycle
    - Use Kiro purple (#790ECB) as default color
    - _Requirements: 2.4, 2.5_
  
  - [x] 2.2 Add trail particle generation in game loop
    - Add lastTrailTime tracking variable
    - Implement generateTrailParticles() function with 50-100ms interval
    - Check for player movement (velocityX !== 0 or velocityY !== 0)
    - Create trail particles at player center position
    - Call from gameLoop() on each frame
    - _Requirements: 2.1, 2.2, 2.3_
  
  - [ ]* 2.3 Write property test for trail particle generation during movement
    - **Property 4: Trail Particle Generation During Movement**
    - **Validates: Requirements 2.1, 2.2, 2.3**
  
  - [ ]* 2.4 Write property test for trail particle lifecycle
    - **Property 5: Trail Particle Lifecycle**
    - **Validates: Requirements 2.4, 2.5**

- [x] 3. Checkpoint - Verify trail effects work correctly
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 4. Implement Explosion Effects on Collision
  - [x] 4.1 Create ExplosionParticle class extending Particle
    - Extend Particle with velocity, angle, and maxLife (0.8 seconds) properties
    - Calculate per-frame velocity (vx, vy) from angle and velocity (50-200 px/s)
    - Use orange (#FF6600) as default color
    - _Requirements: 3.4, 3.5_
  
  - [x] 4.2 Add createExplosion() function
    - Generate 8-15 particles radiating in circular pattern
    - Calculate angles evenly distributed around 360 degrees
    - Create ExplosionParticle instances with randomized velocities
    - _Requirements: 3.3, 3.4_
  
  - [x] 4.3 Integrate explosion triggers in collision detection
    - Add explosion effect calls in updatePlayer() for side collisions
    - Add explosion effect calls in updatePlayer() for ceiling collisions
    - Position explosions at collision contact points
    - _Requirements: 3.1, 3.2_
  
  - [ ]* 4.4 Write property test for collision explosion creation
    - **Property 6: Collision Explosion Creation**
    - **Validates: Requirements 3.1, 3.2, 3.3**
  
  - [ ]* 4.5 Write property test for explosion particle velocity bounds
    - **Property 7: Explosion Particle Velocity Bounds**
    - **Validates: Requirements 3.4**
  
  - [ ]* 4.6 Write property test for explosion particle lifecycle
    - **Property 8: Explosion Particle Lifecycle**
    - **Validates: Requirements 3.5**

- [ ] 5. Implement Proximity Sparkle Effects
  - [x] 5.1 Create ProximityTracker object
    - Add triggeredObstacles Set to track which obstacles triggered sparkles
    - Implement checkProximity() method with distance calculation
    - Add logic to mark obstacles as triggered and reset when player moves away
    - _Requirements: 4.4, 4.5_
  
  - [x] 5.2 Modify createSparkles() to accept particle count parameter
    - Update existing createSparkles() function signature to accept count (default 5)
    - Use count parameter for proximity sparkles (3-6 particles)
    - Ensure sparkle colors use Kiro brand palette
    - _Requirements: 4.2, 4.3_
  
  - [x] 5.3 Integrate proximity detection in game loop
    - Call ProximityTracker.checkProximity() in gameLoop()
    - Pass player and platforms array to proximity checker
    - Trigger sparkles when within 30 pixels without collision
    - _Requirements: 4.1_
  
  - [ ]* 5.4 Write property test for proximity sparkle triggering
    - **Property 9: Proximity Sparkle Triggering**
    - **Validates: Requirements 4.1, 4.2, 4.4**
  
  - [ ]* 5.5 Write property test for proximity trigger reset
    - **Property 10: Proximity Trigger Reset**
    - **Validates: Requirements 4.5**
  
  - [ ]* 5.6 Write property test for particle brand color compliance
    - **Property 11: Particle Brand Color Compliance**
    - **Validates: Requirements 4.3, 5.3**

- [x] 6. Checkpoint - Verify explosion and sparkle effects work correctly
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 7. Enhance Confetti System for High Score Celebration
  - [x] 7.1 Add high score confetti triggering logic
    - Add hasTriggeredConfetti flag to track if confetti shown for current high score
    - Check in checkCollectibles() if score exceeds high score
    - Trigger confetti only once per high score threshold
    - Reset flag when new high score is achieved
    - _Requirements: 5.1, 5.5_
  
  - [x] 7.2 Update Confetti class to use brand palette colors
    - Modify Confetti constructor to use Kiro brand colors (#790ECB, #9a3ee0, etc.)
    - Ensure confetti count is between 30-50 pieces
    - Verify gravity and rotation are applied in update()
    - _Requirements: 5.2, 5.3, 5.4_
  
  - [-] 7.3 Add confetti cleanup for off-screen pieces
    - Update confetti array filtering to remove pieces below canvas height
    - Implement in updateParticles() or separate updateConfetti() function
    - _Requirements: 5.6_
  
  - [ ]* 7.4 Write property test for high score confetti triggering
    - **Property 12: High Score Confetti Triggering**
    - **Validates: Requirements 5.1, 5.2, 5.5**
  
  - [ ]* 7.5 Write property test for confetti physics
    - **Property 13: Confetti Physics**
    - **Validates: Requirements 5.4**
  
  - [ ]* 7.6 Write property test for confetti cleanup
    - **Property 14: Confetti Cleanup**
    - **Validates: Requirements 5.6**

- [ ] 8. Implement Player Summersault Animation
  - [~] 8.1 Create AnimationState object for rotation tracking
    - Add AnimationState object with properties: rotation, facingDirection, isJumping, jumpStartTime, jumpDuration, rotationSpeed
    - Initialize rotation to 0, facingDirection to 1 (right)
    - _Requirements: 6.7_
  
  - [~] 8.2 Implement updatePlayerRotation() function
    - Track facing direction from player velocityX
    - Detect jump start when player leaves ground
    - Calculate jump duration based on jumpPower and gravity
    - Calculate rotation speed for 360 degrees over jump duration
    - Update rotation each frame during jump
    - Reset rotation to 0 on landing
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7_
  
  - [~] 8.3 Create renderPlayerWithRotation() function
    - Use ctx.save() and ctx.restore() for isolated transformation
    - Translate to player center point
    - Apply rotation using ctx.rotate()
    - Draw player sprite centered at origin
    - _Requirements: 6.8_
  
  - [~] 8.4 Integrate rotation animation in game loop
    - Call updatePlayerRotation() in gameLoop() before render
    - Replace existing player rendering with renderPlayerWithRotation()
    - Ensure rotation doesn't affect collision detection
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6_
  
  - [ ]* 8.5 Write property test for jump rotation direction
    - **Property 15: Jump Rotation Direction**
    - **Validates: Requirements 6.1, 6.2, 6.3**
  
  - [ ]* 8.6 Write property test for jump rotation completion
    - **Property 16: Jump Rotation Completion**
    - **Validates: Requirements 6.4**
  
  - [ ]* 8.7 Write property test for rotation speed synchronization
    - **Property 17: Rotation Speed Synchronization**
    - **Validates: Requirements 6.5**
  
  - [ ]* 8.8 Write property test for landing rotation reset
    - **Property 18: Landing Rotation Reset**
    - **Validates: Requirements 6.6**
  
  - [ ]* 8.9 Write property test for facing direction tracking
    - **Property 19: Facing Direction Tracking**
    - **Validates: Requirements 6.7**

- [ ] 9. Add Particle System Performance Optimization
  - [~] 9.1 Implement particle count limiting
    - Add MAX_PARTICLES constant (500)
    - Cap total particles in updateParticles() by removing oldest
    - Monitor performance and adjust limit if needed
    - _Design: Error Handling - Particle System Performance_
  
  - [~] 9.2 Add performance monitoring
    - Track frame times to detect performance issues
    - Log warnings if frame rate drops below 50 FPS
    - Provide console feedback for debugging
    - _Design: Error Handling - Particle System Performance_

- [ ] 10. Final Integration and Testing
  - [~] 10.1 Wire all systems together in game loop
    - Ensure all new functions are called in correct order
    - Verify no conflicts with existing game systems
    - Test that game remains playable with all effects active
    - _All Requirements_
  
  - [ ]* 10.2 Write integration tests for end-to-end game session
    - Test complete game session with all effects
    - Verify score persistence after page reload
    - Test high score updates correctly
    - _All Requirements_
  
  - [~] 10.3 Test error handling scenarios
    - Test with LocalStorage disabled
    - Test with corrupted LocalStorage data
    - Verify graceful degradation when errors occur
    - _Design: Error Handling_

- [~] 11. Final checkpoint - Ensure all tests pass and game is fully functional
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional property-based tests and can be skipped for faster MVP
- Each task references specific requirements for traceability
- All code modifications are to game-application/game.js
- No build tools or frameworks required - direct file editing
- Test in browser by refreshing game-application/index.html
- Checkpoints ensure incremental validation and user feedback
- Property tests validate universal correctness properties using fast-check library
- Unit tests validate specific examples and edge cases
- Maintain 60 FPS performance throughout implementation
