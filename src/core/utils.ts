/**
 * 工具函数
 */

/** 生成唯一 ID */
export function generateId(): string {
  return crypto.randomUUID();
}

/** 触发浏览器下载文件 */
export function downloadFile(data: string, filename: string): void {
  const link = document.createElement('a');
  link.href = data;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/** 触发浏览器下载 JSON 文件 */
export function downloadJson(json: object, filename: string): void {
  const data = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(json, null, 2));
  downloadFile(data, filename);
}

/**
 * 防抖函数
 */
export function debounce<T extends (...args: any[]) => any>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timer: ReturnType<typeof setTimeout> | null = null;
  return function (this: any, ...args: Parameters<T>) {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      fn.apply(this, args);
      timer = null;
    }, delay);
  };
}

/**
 * 节流函数
 */
export function throttle<T extends (...args: any[]) => any>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let lastTime = 0;
  return function (this: any, ...args: Parameters<T>) {
    const now = Date.now();
    if (now - lastTime >= delay) {
      fn.apply(this, args);
      lastTime = now;
    }
  };
}
