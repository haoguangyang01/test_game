import pygame
import random
import math
from enum import Enum

# 初始化pygame
pygame.init()

# 游戏常数
WINDOW_WIDTH = 1000
WINDOW_HEIGHT = 700
FPS = 60

# 颜色定义
BLACK = (0, 0, 0)
WHITE = (255, 255, 255)
CYAN = (0, 255, 255)
YELLOW = (255, 255, 0)
RED = (255, 0, 0)
GREEN = (0, 255, 0)
ORANGE = (255, 165, 0)
GRAY = (128, 128, 128)

class Player:
    """玩家飞机"""
    def __init__(self, x, y):
        self.x = x
        self.y = y
        self.width = 20
        self.height = 20
        self.speed = 5
        self.health = 100
    
    def handle_input(self, keys):
        """处理玩家输入"""
        # WASD控制
        if keys[pygame.K_w]:
            self.y = max(0, self.y - self.speed)
        if keys[pygame.K_s]:
            self.y = min(WINDOW_HEIGHT - self.height, self.y + self.speed)
        if keys[pygame.K_a]:
            self.x = max(0, self.x - self.speed)
        if keys[pygame.K_d]:
            self.x = min(WINDOW_WIDTH - self.width, self.x + self.speed)
        
        # 方向键控制
        if keys[pygame.K_UP]:
            self.y = max(0, self.y - self.speed)
        if keys[pygame.K_DOWN]:
            self.y = min(WINDOW_HEIGHT - self.height, self.y + self.speed)
        if keys[pygame.K_LEFT]:
            self.x = max(0, self.x - self.speed)
        if keys[pygame.K_RIGHT]:
            self.x = min(WINDOW_WIDTH - self.width, self.x + self.speed)
    
    def draw(self, surface):
        """绘制飞机"""
        # 绘制飞机主体
        pygame.draw.polygon(surface, CYAN, [
            (self.x + self.width // 2, self.y),  # 顶部
            (self.x + self.width, self.y + self.height),  # 右下
            (self.x + self.width // 2, self.y + self.height - 5),  # 中下
            (self.x, self.y + self.height)  # 左下
        ])
        
        # 绘制眼睛
        pygame.draw.circle(surface, WHITE, (self.x + self.width // 2 - 2, self.y + 5), 2)
        pygame.draw.circle(surface, WHITE, (self.x + self.width // 2 + 2, self.y + 5), 2)
    
    def get_rect(self):
        """获取碰撞矩形"""
        return pygame.Rect(self.x, self.y, self.width, self.height)

class Bullet:
    """敌人子弹"""
    def __init__(self, x, y, target_x, target_y):
        self.x = x
        self.y = y
        self.radius = 4
        self.speed = 3
        self.base_speed = 3
        self.life_time = 0  # 生存时间（帧数）
        
        # 计算初始方向向量
        dx = target_x - x
        dy = target_y - y
        distance = math.sqrt(dx * dx + dy * dy)
        
        if distance > 0:
            self.vx = (dx / distance) * self.speed
            self.vy = (dy / distance) * self.speed
        else:
            self.vx = 0
            self.vy = 0
        
        # 追踪参数
        self.track_strength = 0.02  # 追踪强度（0-1之间，越大追踪越强）
        self.direct_strength = 0.98  # 直线强度
    
    def update(self, player_x, player_y):
        """更新子弹位置，半直线半追踪式运动"""
        self.life_time += 1
        
        # 根据生存时间增加速度 - 每100帧增加0.5倍速
        speed_multiplier = 1.0 + (self.life_time / 200.0)
        current_speed = self.base_speed * speed_multiplier
        
        # 计算指向玩家的方向
        dx = player_x - self.x
        dy = player_y - self.y
        distance = math.sqrt(dx * dx + dy * dy)
        
        if distance > 0:
            # 玩家方向的单位向量
            player_vx = (dx / distance) * current_speed
            player_vy = (dy / distance) * current_speed
            
            # 混合直线和追踪：主要保持原方向，逐渐追踪玩家
            self.vx = self.vx * self.direct_strength + player_vx * self.track_strength
            self.vy = self.vy * self.direct_strength + player_vy * self.track_strength
        
        self.x += self.vx
        self.y += self.vy
    
    def is_out_of_bounds(self):
        """检查子弹是否超出屏幕"""
        return (self.x < -10 or self.x > WINDOW_WIDTH + 10 or
                self.y < -10 or self.y > WINDOW_HEIGHT + 10)
    
    def draw(self, surface):
        """绘制子弹"""
        pygame.draw.circle(surface, RED, (int(self.x), int(self.y)), self.radius)
        pygame.draw.circle(surface, ORANGE, (int(self.x), int(self.y)), self.radius, 1)
    
    def get_rect(self):
        """获取碰撞矩形"""
        return pygame.Rect(self.x - self.radius, self.y - self.radius,
                          self.radius * 2, self.radius * 2)

class Game:
    def __init__(self):
        self.screen = pygame.display.set_mode((WINDOW_WIDTH, WINDOW_HEIGHT))
        pygame.display.set_caption("看谁跑得快 - Bullet Dodge")
        self.clock = pygame.time.Clock()
        self.font = pygame.font.Font(None, 36)
        self.font_large = pygame.font.Font(None, 72)
        self.font_small = pygame.font.Font(None, 24)
        
        self.reset_game()
    
    def reset_game(self):
        """重置游戏状态"""
        self.player = Player(WINDOW_WIDTH // 2, WINDOW_HEIGHT // 2)
        self.bullets = []
        self.score = 0
        self.time_survived = 0
        self.game_over = False
        self.paused = False
        self.bullet_spawn_timer = 0
        self.bullet_spawn_interval = 120  # 初始生成间隔（帧数）
        self.max_bullets_per_spawn = 1
        self.difficulty_level = 1
        self.spawn_count = 0  # 生成次数计数
    
    def spawn_bullets(self):
        """生成新子弹"""
        self.bullet_spawn_timer += 1
        
        if self.bullet_spawn_timer >= self.bullet_spawn_interval:
            self.bullet_spawn_timer = 0
            self.spawn_count += 1
            
            # 根据生成次数增加难度 - 子弹数量增加10倍
            self.difficulty_level = 1 + (self.spawn_count // 10)
            self.bullet_spawn_interval = max(12, 120 - (self.difficulty_level * 15))
            self.max_bullets_per_spawn = min(300, 30 + (self.difficulty_level * 20))  # 10倍增长
            
            # 随机生成1到max_bullets_per_spawn个子弹
            bullet_count = random.randint(1, self.max_bullets_per_spawn)
            
            for _ in range(bullet_count):
                # 从屏幕四个边界随机选择生成点
                edge = random.choice(['top', 'bottom', 'left', 'right'])
                
                if edge == 'top':
                    x = random.randint(0, WINDOW_WIDTH)
                    y = -10
                elif edge == 'bottom':
                    x = random.randint(0, WINDOW_WIDTH)
                    y = WINDOW_HEIGHT + 10
                elif edge == 'left':
                    x = -10
                    y = random.randint(0, WINDOW_HEIGHT)
                else:  # right
                    x = WINDOW_WIDTH + 10
                    y = random.randint(0, WINDOW_HEIGHT)
                
                # 创建子弹，指向玩家位置附近（增加随机性）
                target_x = self.player.x + random.randint(-50, 50)
                target_y = self.player.y + random.randint(-50, 50)
                
                bullet = Bullet(x, y, target_x, target_y)
                self.bullets.append(bullet)
    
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
        
        return True
    
    def update(self):
        """更新游戏状态"""
        if self.game_over or self.paused:
            return
        
        # 获取按键状态
        keys = pygame.key.get_pressed()
        self.player.handle_input(keys)
        
        # 生成子弹
        self.spawn_bullets()
        
        # 更新子弹
        for bullet in self.bullets[:]:
            bullet.update(self.player.x, self.player.y)
            
            # 移除超出屏幕的子弹
            if bullet.is_out_of_bounds():
                self.bullets.remove(bullet)
                continue
            
            # 检查碰撞
            if self.player.get_rect().colliderect(bullet.get_rect()):
                self.game_over = True
                return
        
        # 增加存活时间
        self.time_survived += 1
        self.score = self.time_survived // 6  # 转换为秒数（60帧=1秒）
    
    def draw(self):
        """绘制游戏画面"""
        self.screen.fill(BLACK)
        
        # 绘制星空背景
        for i in range(100):
            random.seed(i)
            x = random.randint(0, WINDOW_WIDTH)
            y = random.randint(0, WINDOW_HEIGHT)
            pygame.draw.circle(self.screen, GRAY, (x, y), 1)
        
        # 绘制玩家
        self.player.draw(self.screen)
        
        # 绘制子弹
        for bullet in self.bullets:
            bullet.draw(self.screen)
        
        # 绘制信息栏
        self._draw_ui()
        
        # 绘制暂停信息
        if self.paused:
            pause_text = self.font_large.render("暂停", True, YELLOW)
            text_rect = pause_text.get_rect(
                center=(WINDOW_WIDTH // 2, WINDOW_HEIGHT // 2)
            )
            self.screen.blit(pause_text, text_rect)
        
        # 绘制游戏结束信息
        if self.game_over:
            self._draw_game_over_screen()
        
        pygame.display.flip()
    
    def _draw_ui(self):
        """绘制用户界面"""
        # 存活时间（秒）
        seconds = self.score
        time_text = self.font.render(f"存活时间: {seconds}s", True, CYAN)
        self.screen.blit(time_text, (10, 10))
        
        # 难度等级
        difficulty_text = self.font_small.render(
            f"难度等级: {self.difficulty_level} | 子弹数: {len(self.bullets)}",
            True,
            YELLOW
        )
        self.screen.blit(difficulty_text, (10, 50))
        
        # 控制提示
        controls_text = self.font_small.render(
            "方向: WASD 或 ↑↓←→  |  暂停: 空格",
            True,
            GRAY
        )
        self.screen.blit(controls_text, (10, WINDOW_HEIGHT - 30))
    
    def _draw_game_over_screen(self):
        """绘制游戏结束屏幕"""
        # 半透明背景
        overlay = pygame.Surface((WINDOW_WIDTH, WINDOW_HEIGHT))
        overlay.set_alpha(100)
        overlay.fill(BLACK)
        self.screen.blit(overlay, (0, 0))
        
        # 游戏结束文本
        game_over_text = self.font_large.render("游戏结束!", True, RED)
        game_over_rect = game_over_text.get_rect(
            center=(WINDOW_WIDTH // 2, WINDOW_HEIGHT // 2 - 80)
        )
        self.screen.blit(game_over_text, game_over_rect)
        
        # 存活时间
        time_text = self.font.render(
            f"存活时间: {self.score}秒",
            True,
            WHITE
        )
        time_rect = time_text.get_rect(
            center=(WINDOW_WIDTH // 2, WINDOW_HEIGHT // 2 - 10)
        )
        self.screen.blit(time_text, time_rect)
        
        # 难度等级
        difficulty_text = self.font.render(
            f"达到难度等级: {self.difficulty_level}",
            True,
            YELLOW
        )
        difficulty_rect = difficulty_text.get_rect(
            center=(WINDOW_WIDTH // 2, WINDOW_HEIGHT // 2 + 30)
        )
        self.screen.blit(difficulty_text, difficulty_rect)
        
        # 重新开始提示
        restart_text = self.font_small.render(
            "按 R 重新开始, 按 Q 退出",
            True,
            CYAN
        )
        restart_rect = restart_text.get_rect(
            center=(WINDOW_WIDTH // 2, WINDOW_HEIGHT // 2 + 100)
        )
        self.screen.blit(restart_text, restart_rect)
    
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
    game = Game()
    game.run()
