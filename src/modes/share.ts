import { exhibitURL, type Exhibit } from '../core/exhibit-links';
import { icon } from '../core/ui';

/** Keep feedback inside the active dialog. Use the same fallback when copying scores. */
export function mountCopy(host: HTMLElement, value: string, type: '档案链接' | '探究链接' | '成绩码') {
  const score = type === '成绩码';
  host.innerHTML = `<button type="button" ${score ? 'class="btn" id="share-score"' : 'class="text-btn copy-link"'}>${icon('Copy', 16)} 复制${type}</button>
    <span role="status"></span><input type="text" readonly hidden aria-label="手动复制${score ? '成绩码' : '链接'}">`;
  const button = host.querySelector('button')!;
  const status = host.querySelector('[role="status"]')!;
  const input = host.querySelector('input')!;
  input.addEventListener('focus', () => input.select());
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(value);
      status.textContent = score ? '成绩码已复制' : '已复制，仅包含展览地址';
      input.hidden = true;
    } catch {
      if (!host.isConnected) return;
      input.value = value;
      input.hidden = false;
      status.textContent = score ? '请手动复制下方成绩码' : '请手动复制下方地址';
      input.focus();
      input.select();
    }
  });
}

export function mountShare(host: HTMLElement, exhibit: Exhibit) {
  mountCopy(host, exhibitURL(exhibit, location.href), exhibit.kind === 'inquiry' ? '探究链接' : '档案链接');
}
