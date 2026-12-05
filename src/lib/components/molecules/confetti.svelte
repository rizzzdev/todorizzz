<script lang="ts">
  let canvas: HTMLCanvasElement | null = $state(null);

  interface Particle {
    x: number;
    y: number;
    size: number;
    speedX: number;
    speedY: number;
    color: string;
    rotation: number;
    rotationSpeed: number;
    opacity: number;
  }

  const colors = [
    '#7B1124', // Maroon
    '#93132E', // Crimson
    '#C2410C', // Terracotta
    '#D97706', // Gold/Amber
    '#10B981', // Emerald
    '#F4EFE6'  // Cream
  ];

  export function burst(originX?: number, originY?: number): void {
    if (!canvas) return;
    const canvasContext = canvas.getContext('2d');
    if (!canvasContext) return;

    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;

    const startX = originX !== undefined ? originX : rect.width / 2;
    const startY = originY !== undefined ? originY : rect.height / 3;

    const particles: Particle[] = [];
    const count = 45;

    for (let particleIndex = 0; particleIndex < count; particleIndex++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 3 + Math.random() * 6;
      particles.push({
        x: startX,
        y: startY,
        size: 4 + Math.random() * 6,
        speedX: Math.cos(angle) * speed,
        speedY: Math.sin(angle) * speed - 2,
        color: colors[Math.floor(Math.random() * colors.length)],
        rotation: Math.random() * 360,
        rotationSpeed: (Math.random() - 0.5) * 10,
        opacity: 1
      });
    }

    let frameId: number;
    function animate() {
      if (!canvasContext || !canvas) return;
      canvasContext.clearRect(0, 0, canvas.width, canvas.height);

      let alive = false;
      particles.forEach((particle) => {
        particle.x += particle.speedX;
        particle.y += particle.speedY;
        particle.speedY += 0.15; // Gravity
        particle.rotation += particle.rotationSpeed;
        particle.opacity -= 0.015;

        if (particle.opacity > 0) {
          alive = true;
          canvasContext.save();
          canvasContext.translate(particle.x, particle.y);
          canvasContext.rotate((particle.rotation * Math.PI) / 180);
          canvasContext.globalAlpha = Math.max(0, particle.opacity);
          canvasContext.fillStyle = particle.color;
          canvasContext.fillRect(-particle.size / 2, -particle.size / 2, particle.size, particle.size * 0.6);
          canvasContext.restore();
        }
      });

      if (alive) {
        frameId = requestAnimationFrame(animate);
      } else {
        canvasContext.clearRect(0, 0, canvas.width, canvas.height);
      }
    }

    animate();
  }
</script>

<canvas
  bind:this={canvas}
  class="pointer-events-none fixed inset-0 z-50 w-full h-full"
  aria-hidden="true"
></canvas>
