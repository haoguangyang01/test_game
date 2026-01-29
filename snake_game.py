import pygame
import random
from enum import Enum
from collections import deque

# 初始化pygame
pygame.init()

# 定义方向枚举
class Direction(Enum):
    UP = (0, -1)
    DOWN = (0, 1)
    LEFT = (-1, 0)
    RIGHT = (1, 0)

# 游戏常数
WINDOW_WIDTH = 800
WINDOW_HEIGHT = 600
GRID_SIZE = 20
GRID_WIDTH = WINDOW_WIDTH // GRID_SIZE
GRID_HEIGHT = WINDOW_HEIGHT // GRID_SIZE
FPS = 10

# 颜色定义
BLACK = (0, 0, 0)
WHITE = (255, 255, 255)
RED = (255, 0, 0)
GREEN = (0, 255, 0)
YELLOW = (255, 255, 0)
GRAY = (128, 128, 128)

class SnakeGame:
    def __init__(self):
        self.screen = pygame.display.set_mode((WINDOW_WIDTH, WINDOW_HEIGHT))
        pygame.display.set_caption("贪吃蛇游戏")
        self.clock = pygame.time.Clock()
        self.font = pygame.font.Font(None, 36)
        self.font_large = pygame.font.Font(None, 72)
        self.font_small = pygame.font.Font(None, 24)
        
        self.reset_game()
    
    def reset_game(self):
        """重置游戏状态"""
        # 蛇的初始位置（使用deque存储蛇身体）
        self.snake = deque([
            (GRID_WIDTH // 2, GRID_HEIGHT // 2),
            (GRID_WIDTH // 2 - 1, GRID_HEIGHT // 2),
            (GRID_WIDTH // 2 - 2, GRID_HEIGHT // 2)
        ])
        
        # 初始方向
        self.direction = Direction.RIGHT
        self.next_direction = Direction.RIGHT
        
        # 食物位置
        self.food = self.generate_food()
        
        # 游戏状态
        self.score = 0
        self.game_over = False
        self.paused = False
    
    def generate_food(self):
        """随机生成食物位置"""
        while True:
            x = random.randint(0, GRID_WIDTH - 1)
            y = random.randint(0, GRID_HEIGHT - 1)
            if (x, y) not in self.snake:
                return (x, y)
    
    def handle_input(self):
        """处理输入事件"""
        for event in pygame.event.get():
            if event.type == pygame.QUIT:
                return False
            
            if event.type == pygame.KEYDOWN:
                # 暂停/继续
                if event.key == pygame.K_SPACE:
                    self.paused = not self.paused
                
                # 重新开始
                if event.key == pygame.K_r:
                    self.reset_game()
                
                # 方向控制
                if event.key == pygame.K_UP or event.key == pygame.K_w:
                    if self.direction != Direction.DOWN:
                        self.next_direction = Direction.UP
                elif event.key == pygame.K_DOWN or event.key == pygame.K_s:
                    if self.direction != Direction.UP:
                        self.next_direction = Direction.DOWN
                elif event.key == pygame.K_LEFT or event.key == pygame.K_a:
                    if self.direction != Direction.RIGHT:
                        self.next_direction = Direction.LEFT
                elif event.key == pygame.K_RIGHT or event.key == pygame.K_d:
                    if self.direction != Direction.LEFT:
                        self.next_direction = Direction.RIGHT
        
        return True
    
    def update(self):
        """更新游戏状态"""
        if self.game_over or self.paused:
            return
        
        # 更新方向
        self.direction = self.next_direction
        
        # 计算新的蛇头位置
        head_x, head_y = self.snake[0]
        dx, dy = self.direction.value
        new_head = (head_x + dx, head_y + dy)
        
        # 检查碰撞（边界）
        if (new_head[0] < 0 or new_head[0] >= GRID_WIDTH or
            new_head[1] < 0 or new_head[1] >= GRID_HEIGHT):
            self.game_over = True
            return
        
        # 检查碰撞（自身）
        if new_head in self.snake:
            self.game_over = True
            return
        
        # 添加新的蛇头
        self.snake.appendleft(new_head)
        
        # 检查是否吃到食物
        if new_head == self.food:
            self.score += 10
            self.food = self.generate_food()
        else:
            # 没吃到食物就移除蛇尾
            self.snake.pop()
    
    def draw(self):
        """绘制游戏画面"""
        self.screen.fill(BLACK)
        
        # 绘制网格（可选）
        for x in range(0, WINDOW_WIDTH, GRID_SIZE):
            pygame.draw.line(self.screen, GRAY, (x, 0), (x, WINDOW_HEIGHT), 1)
        for y in range(0, WINDOW_HEIGHT, GRID_SIZE):
            pygame.draw.line(self.screen, GRAY, (0, y), (WINDOW_WIDTH, y), 1)
        
        # 绘制蛇
        for i, (x, y) in enumerate(self.snake):
            rect = pygame.Rect(x * GRID_SIZE, y * GRID_SIZE, GRID_SIZE, GRID_SIZE)
            if i == 0:
                # 蛇头用不同的颜色
                pygame.draw.rect(self.screen, GREEN, rect)
                pygame.draw.rect(self.screen, WHITE, rect, 2)
            else:
                pygame.draw.rect(self.screen, GREEN, rect)
                pygame.draw.rect(self.screen, GRAY, rect, 1)
        
        # 绘制食物
        food_rect = pygame.Rect(
            self.food[0] * GRID_SIZE,
            self.food[1] * GRID_SIZE,
            GRID_SIZE,
            GRID_SIZE
        )
        pygame.draw.rect(self.screen, RED, food_rect)
        pygame.draw.circle(
            self.screen,
            YELLOW,
            (self.food[0] * GRID_SIZE + GRID_SIZE // 2,
             self.food[1] * GRID_SIZE + GRID_SIZE // 2),
            GRID_SIZE // 3
        )
        
        # 绘制分数
        score_text = self.font.render(f"得分: {self.score}", True, WHITE)
        self.screen.blit(score_text, (10, 10))
        
        # 绘制暂停信息
        if self.paused:
            pause_text = self.font_large.render("暂停", True, YELLOW)
            text_rect = pause_text.get_rect(
                center=(WINDOW_WIDTH // 2, WINDOW_HEIGHT // 2)
            )
            self.screen.blit(pause_text, text_rect)
        
        # 绘制游戏结束信息
        if self.game_over:
            game_over_text = self.font_large.render("游戏结束!", True, RED)
            text_rect = game_over_text.get_rect(
                center=(WINDOW_WIDTH // 2, WINDOW_HEIGHT // 2 - 40)
            )
            self.screen.blit(game_over_text, text_rect)
            
            final_score_text = self.font.render(
                f"最终得分: {self.score}",
                True,
                WHITE
            )
            score_rect = final_score_text.get_rect(
                center=(WINDOW_WIDTH // 2, WINDOW_HEIGHT // 2 + 20)
            )
            self.screen.blit(final_score_text, score_rect)
            
            restart_text = self.font_small.render(
                "按 R 重新开始, 按 Q 退出",
                True,
                GRAY
            )
            restart_rect = restart_text.get_rect(
                center=(WINDOW_WIDTH // 2, WINDOW_HEIGHT // 2 + 80)
            )
            self.screen.blit(restart_text, restart_rect)
        
        # 绘制控制提示
        controls_text = self.font_small.render(
            "方向: 方向键或 WASD  |  暂停: 空格",
            True,
            GRAY
        )
        self.screen.blit(controls_text, (10, WINDOW_HEIGHT - 30))
        
        pygame.display.flip()
    
    def run(self):
        """主游戏循环"""
        running = True
        while running:
            running = self.handle_input()
            self.update()
            self.draw()
            self.clock.tick(FPS)
        
        pygame.quit()

if __name__ == "__main__":
    game = SnakeGame()
    game.run()
