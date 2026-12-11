# Main game file: level generation, movement, hazards, coins, and door.

import random

import pyxel
import sprite


W, H = 160, 120
LEVEL_WIDTH = 900

CHARACTER_SPEED = 2.0
GRAVITY = 0.25
JUMP_STRENGTH = -3.7

PLATFORM_COUNT = 10
BONUS_PLATFORM_COUNT = 4
PLATFORM_MIN_WIDTH = 24
PLATFORM_MAX_WIDTH = 32
MIN_PLATFORM_GAP = 20
MAX_PLATFORM_GAP = 38
JUMP_SAFETY_MARGIN = 10
MIN_HEIGHT_DIFFERENCE = 16 # Minimum vertical distance between platforms to ensure jumpability.


def clamp(value, low, high):
    # Keeps a value within the specified range.
    return max(low, min(value, high))


def platforms_too_close(first, second, clearance=8):
    # Return True if the platform rectangles overlap or are closer
    # than the required clearance in both directions.
    x1, y1, w1, h1 = first
    x2, y2, w2, h2 = second

    horizontal_gap = max(x1 - (x2 + w2), x2 - (x1 + w1), 0)
    vertical_gap = max(y1 - (y2 + h2), y2 - (y1 + h1), 0)

    return horizontal_gap < clearance and vertical_gap < clearance


class Game:
    def __init__(self):
        self.score = 0
        self.coins_collected = 0
        self.game_state = "START"
        self.is_on_ground = False
        self.camera_x = 0

        self.door_active = False
        self.door_x = 0
        self.door_y = 0

        self.generate_level()
        self.Player = sprite.PlayerSprite(10, H - 20)

        pyxel.init(W, H, title="Cave Traps 0.1")
        pyxel.load("cave_traps.pyxres")
        pyxel.run(self.update, self.draw)

    def simulate_jump_reach(self, relative_target_y):
        # Measures horizontal travel until a falling jump reaches a platform.
        vertical_speed = JUMP_STRENGTH
        vertical_position = 0.0
        horizontal_distance = 0.0

        for _ in range(120):
            previous_y = vertical_position
            vertical_speed += GRAVITY
            vertical_position += vertical_speed
            horizontal_distance += CHARACTER_SPEED

            # Only count reaching the platform while falling.
            if (
                vertical_speed > 0
                and previous_y <= relative_target_y <= vertical_position
            ):
                return horizontal_distance

        return None

    def generate_level(self):
        # Create the main route.
        self.Platforms = [(0, H - 10, 40, 10)]
        self.Coins = []
        self.Enemies = []
        self.coins_collected = 0
        self.door_active = False

        previous_y = H - 10
        current_right_edge = 40

        for _ in range(PLATFORM_COUNT):
            possible_heights = []

            for candidate_y in range(28, H - 15):
                if abs(candidate_y - previous_y) < MIN_HEIGHT_DIFFERENCE:
                    continue

                forward_reach = self.simulate_jump_reach(
                    candidate_y - previous_y
                )
                backward_reach = self.simulate_jump_reach(
                    previous_y - candidate_y
                )

                if forward_reach is None or backward_reach is None:
                    continue

                two_way_reach = min(forward_reach, backward_reach)
                if two_way_reach >= MIN_PLATFORM_GAP + JUMP_SAFETY_MARGIN:
                    possible_heights.append((candidate_y, two_way_reach))

            if possible_heights:
                platform_y, reach = random.choice(possible_heights)
            else:
                platform_y = previous_y
                reach = MIN_PLATFORM_GAP + JUMP_SAFETY_MARGIN

            platform_width = random.randint(
                PLATFORM_MIN_WIDTH,
                PLATFORM_MAX_WIDTH,
            )

            max_gap = min(
                MAX_PLATFORM_GAP,
                int(reach) - JUMP_SAFETY_MARGIN,
            )
            gap = random.randint(MIN_PLATFORM_GAP, max_gap)

            platform_x = current_right_edge + gap
            self.Platforms.append((platform_x, platform_y, platform_width, 8))

            current_right_edge = platform_x + platform_width
            previous_y = platform_y

        # Add bonus platforms above route platforms spread across the level.
        main_route = self.Platforms[1:].copy()

        for bonus_index in range(BONUS_PLATFORM_COUNT):
            if not main_route:
                break

            # Choose a different section of the route for each bonus platform.
            preferred_index = round(
                bonus_index * (len(main_route) - 1)
                / max(1, BONUS_PLATFORM_COUNT - 1)
            )
            parent_indexes = sorted(
                range(len(main_route)),
                key=lambda index: abs(index - preferred_index),
            )

            placed = False

            for parent_index in parent_indexes:
                parent_x, parent_y, parent_width, _ = main_route[parent_index]
                branch_width = random.randint(
                    PLATFORM_MIN_WIDTH,
                    PLATFORM_MAX_WIDTH,
                )

                # Place the branch at least 16 pixels above its parent.
                possible_heights = list(
                    range(max(16, parent_y - 26), parent_y - 15)
                )
                random.shuffle(possible_heights)

                for branch_y in possible_heights:
                    up_reach = self.simulate_jump_reach(branch_y - parent_y)
                    back_reach = self.simulate_jump_reach(parent_y - branch_y)

                    if up_reach is None or back_reach is None:
                        continue

                    max_reach = int(min(up_reach, back_reach)) - JUMP_SAFETY_MARGIN
                    if max_reach < 0:
                        continue

                    # Choose positions across the reachable area around the parent.
                    min_x = max(0, parent_x - branch_width - max_reach)
                    max_x = min(
                        LEVEL_WIDTH - branch_width,
                        parent_x + parent_width + max_reach,
                    )

                    candidate_x_positions = list(range(min_x, max_x + 1))
                    random.shuffle(candidate_x_positions)

                    for branch_x in candidate_x_positions:
                        candidate = (branch_x, branch_y, branch_width, 8)

                        # Check the real edge-to-edge gap against jump reach.
                        horizontal_gap = max(
                            parent_x - (branch_x + branch_width),
                            branch_x - (parent_x + parent_width),
                            0,
                        )
                        if horizontal_gap > max_reach:
                            continue

                        # Enforce clearance from every existing platform.
                        if any(
                            platforms_too_close(candidate, existing, clearance=8)
                            for existing in self.Platforms
                        ):
                            continue

                        self.Platforms.append(candidate)
                        placed = True
                        break

                    if placed:
                        break

                if placed:
                    break

        # Place exactly three coins on different non-start platforms.
        coin_platform_indexes = random.sample(
            range(1, len(self.Platforms)),
            3,
        )

        for index in coin_platform_indexes:
            platform_x, platform_y, platform_width, _ = self.Platforms[index]
            self.Coins.append({
                "x": platform_x + platform_width // 2 - 4,
                "y": platform_y - 12,
                "Value": 10,
                "Collected": False,
            })

        # Put the door on a platform without a coin.
        door_candidates = [
            index
            for index in range(1, len(self.Platforms))
            if index not in coin_platform_indexes
        ]
        door_platform_index = random.choice(door_candidates)

        door_x, door_y, door_width, _ = self.Platforms[door_platform_index]
        self.door_x = door_x + door_width // 2 - 4
        self.door_y = door_y - 8

        # Keep hazards off coin and door platforms.
        hazard_candidates = [
            index
            for index in range(1, len(self.Platforms))
            if index not in coin_platform_indexes
            and index != door_platform_index
        ]

        # Guarantee one enemy per level.
        if hazard_candidates:
            enemy_index = random.choice(hazard_candidates)
            hazard_candidates.remove(enemy_index)
            self.spawn_hazard(self.Platforms[enemy_index], "enemy")

        # Each remaining eligible platform has a 70% chance of a ball.
        for index in hazard_candidates:
            hazard_type = (
                "ball"
                if random.random() < 0.70
                else random.choice(("enemy", "spike"))
            )
            self.spawn_hazard(self.Platforms[index], hazard_type)

    def spawn_hazard(self, platform, hazard_type):
        # Creates a hazard and assigns its movement bounds.
        platform_x, platform_y, platform_width, _ = platform

        if hazard_type == "spike":
            hazard = sprite.SpikeSprite(
                platform_x + platform_width // 2 - 4,
                platform_y - 8,
            )
            hazard.vx = 0

        elif hazard_type == "ball":
            # The ball bounces between the edges of the whole level.
            hazard = sprite.BallSprite(platform_x + 4, platform_y - 8)
            hazard.min_x = 0
            hazard.max_x = LEVEL_WIDTH - hazard.w
            hazard.vx = 1.2

        else:
            # Enemies patrol their platform and do not fall off it.
            hazard = sprite.EnemySprite(platform_x + 4, platform_y - 8)
            hazard.min_x = platform_x
            hazard.max_x = platform_x + platform_width - hazard.w
            hazard.vx = 0.6

        hazard.hazard_type = hazard_type
        self.Enemies.append(hazard)

    def update_enemies(self):
        # Moves enemies and balls; spikes remain stationary.
        for hazard in self.Enemies:
            if hazard.hazard_type == "spike":
                continue

            hazard.x += hazard.vx

            if hazard.x <= hazard.min_x:
                hazard.x = hazard.min_x
                hazard.vx = abs(hazard.vx)
            elif hazard.x >= hazard.max_x:
                hazard.x = hazard.max_x
                hazard.vx = -abs(hazard.vx)

    def overlaps(self, first_x, first_y, first_w, first_h,
                 second_x, second_y, second_w, second_h):
        # Tests whether two rectangular hitboxes overlap.
        return (
            first_x < second_x + second_w
            and first_x + first_w > second_x
            and first_y < second_y + second_h
            and first_y + first_h > second_y
        )

    def check_enemy_collision(self):
        # Touching any hazard ends the run.
        for hazard in self.Enemies:
            if self.overlaps(
                self.Player.x, self.Player.y, self.Player.w, self.Player.h,
                hazard.x, hazard.y, hazard.w, hazard.h,
            ):
                self.game_state = "GAME_OVER"
                return

    def check_coin_collection(self):
        # Collects coins and activates the door after all three are collected.
        for coin in self.Coins:
            if coin["Collected"]:
                continue

            if self.overlaps(
                self.Player.x, self.Player.y, self.Player.w, self.Player.h,
                coin["x"], coin["y"], 8, 8,
            ):
                coin["Collected"] = True
                self.score += coin["Value"]
                self.coins_collected += 1

        if self.coins_collected == 3:
            self.door_active = True

    def control_player(self):
        # Reads movement and jump input.
        self.Player.vx = 0

        if pyxel.btn(pyxel.KEY_LEFT):
            self.Player.vx = -CHARACTER_SPEED
        elif pyxel.btn(pyxel.KEY_RIGHT):
            self.Player.vx = CHARACTER_SPEED

        if pyxel.btnp(pyxel.KEY_UP) and self.is_on_ground:
            self.Player.vy = JUMP_STRENGTH
            self.is_on_ground = False

        # Releasing jump early shortens the jump.
        if not pyxel.btn(pyxel.KEY_UP) and self.Player.vy < 0:
            self.Player.vy += 0.15

    def check_platform_collision(self, old_y):
        # Handles landing on platforms and hitting their sides or undersides.
        self.is_on_ground = False

        for platform_x, platform_y, platform_w, platform_h in self.Platforms:
            if not self.overlaps(
                self.Player.x, self.Player.y, self.Player.w, self.Player.h,
                platform_x, platform_y, platform_w, platform_h,
            ):
                continue

            if self.Player.vy > 0 and old_y + self.Player.h <= platform_y:
                self.Player.y = platform_y - self.Player.h
                self.Player.vy = 0
                self.is_on_ground = True
            elif self.Player.vy < 0 and old_y >= platform_y + platform_h:
                self.Player.y = platform_y + platform_h
                self.Player.vy = 0
            elif self.Player.vx > 0:
                self.Player.x = platform_x - self.Player.w
            elif self.Player.vx < 0:
                self.Player.x = platform_x + platform_w

    def reset_run(self):
        # Death resets the score and generates a fresh level.
        self.score = 0
        self.game_state = "PLAYING"
        self.camera_x = 0
        self.generate_level()

        self.Player.x = 10
        self.Player.y = H - 20
        self.Player.vx = 0
        self.Player.vy = 0
        self.is_on_ground = False

    def next_level(self):
        # A new level is generated while preserving the score.
        self.generate_level()
        self.camera_x = 0

        self.Player.x = 10
        self.Player.y = H - 20
        self.Player.vx = 0
        self.Player.vy = 0
        self.is_on_ground = False

    def update(self):
        if self.game_state == "START":
            if pyxel.btnp(pyxel.KEY_SPACE):
                self.game_state = "PLAYING"
            return

        if self.game_state == "GAME_OVER":
            if pyxel.btnp(pyxel.KEY_SPACE):
                self.reset_run()
            return

        self.control_player()

        self.Player.vy += GRAVITY
        old_y = self.Player.y
        self.Player.update()

        self.Player.x = clamp(
            self.Player.x,
            0,
            LEVEL_WIDTH - self.Player.w,
        )

        self.check_platform_collision(old_y)
        self.check_coin_collection()
        self.update_enemies()
        self.check_enemy_collision()

        if self.game_state == "GAME_OVER":
            return

        if self.Player.y > H + 20:
            self.game_state = "GAME_OVER"
            return

        # Follow the player, keeping the camera inside the level.
        self.camera_x = clamp(
            self.Player.x - W // 2,
            0,
            LEVEL_WIDTH - W,
        )

        # Entering the active door starts the next level.
        if self.door_active and self.overlaps(
            self.Player.x, self.Player.y, self.Player.w, self.Player.h,
            self.door_x, self.door_y, 8, 8,
        ):
            self.next_level()

    def hazard_sprite_position(self, hazard_type):
        # Returns sprite-sheet coordinates for each hazard.
        if hazard_type == "enemy":
            return 8, 0
        if hazard_type == "spike":
            return 16, 0
        return 24, 0

    def draw(self):
        pyxel.cls(6)
        camera_x = self.camera_x

        # Draw platforms.
        for platform_x, platform_y, platform_w, _ in self.Platforms:
            for tile_x in range(0, platform_w, 8):
                pyxel.blt(
                    platform_x + tile_x - camera_x,
                    platform_y,
                    0, 16, 8,
                    8, 8,
                    0,
                )

        # Draw uncollected coins.
        for coin in self.Coins:
            if not coin["Collected"]:
                pyxel.blt(
                    coin["x"] - camera_x,
                    coin["y"],
                    0, 32, 0,
                    8, 8,
                    0,
                )

        # Draw hazards.
        for hazard in self.Enemies:
            source_x, source_y = self.hazard_sprite_position(
                hazard.hazard_type
            )
            pyxel.blt(
                hazard.x - camera_x,
                hazard.y,
                0, source_x, source_y,
                hazard.w, hazard.h,
                0,
            )

        # Draw the door after all coins have been collected.
        if self.door_active:
            pyxel.blt(
                self.door_x - camera_x,
                self.door_y,
                0, 32, 8,
                8, 8,
                0,
            )

        # Draw the player.
        pyxel.blt(
            self.Player.x - camera_x,
            self.Player.y,
            0, 0, 0,
            self.Player.w, self.Player.h,
            0,
        )

        pyxel.text(5, 5, f"Score:{self.score:04d}", 7)
        pyxel.text(5, 13, f"Coins: {self.coins_collected}/3", 10)

        if self.game_state == "START":
            pyxel.text(W // 2 - 40, H // 2 - 4, "Press SPACE to Start", 0)
            pyxel.text(W // 2 - 41, H // 2 - 5, "Press SPACE to Start", 7)

        elif self.game_state == "GAME_OVER":
            pyxel.text(W // 2 - 30, H // 2 - 18, "YOU LOSE!", 0)
            pyxel.text(W // 2 - 31, H // 2 - 19, "YOU LOSE!", 8)
            pyxel.text(W // 2 - 52, H // 2 + 6, "Press SPACE to restart", 0)
            pyxel.text(W // 2 - 53, H // 2 + 5, "Press SPACE to restart", 7)


def main():
    Game()


if __name__ == "__main__":
    main()