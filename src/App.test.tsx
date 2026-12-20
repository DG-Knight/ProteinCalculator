import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { exportBackupJson, createDefaultAppState } from './services/storage';

// จำลองโมดูล virtual:pwa-register/react สำหรับสภาพแวดล้อมทดสอบ Vitest
vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: () => ({
    needRefresh: [false, vi.fn()],
    offlineReady: [false, vi.fn()],
    updateServiceWorker: vi.fn(),
  }),
}));

describe('ProteinCalculator PWA v2.0.0 — Integration & Component Tests', () => {
  beforeEach(() => {
    localStorage.clear();
    window.location.hash = '';
  });

  it('แสดง Golden Reference Vector 99 ก./วัน และรองรับ US Navy Estimator ในแท็บคำนวณ', async () => {
    const user = userEvent.setup();
    render(<App />);

    // ค่าเริ่มต้นต้องแสดง 99 ก./วัน และสูตรน้ำหนักตัวจริง
    expect(screen.getByTestId('protein-target-value')).toHaveTextContent('99');
    expect(screen.getByText(/สูตร: น้ำหนักตัวจริง/)).toBeInTheDocument();

    // สลับเป็นเพศหญิง → แสดงภาวะเฉพาะหญิง
    await user.click(screen.getByRole('button', { name: 'ผู้หญิง' }));
    expect(document.documentElement.getAttribute('data-sex')).toBe('female');
    expect(screen.getByRole('button', { name: /ตั้งครรภ์/ })).toBeInTheDocument();

    // กลับเป็นชายแล้วเปิด US Navy Accordion
    await user.click(screen.getByRole('button', { name: 'ผู้ชาย' }));
    await user.click(screen.getByRole('button', { name: /ไม่รู้ % ไขมัน\?/ }));

    const neckInput = screen.getByLabelText(/รอบคอ/);
    const waistInput = screen.getByLabelText(/รอบเอว/);
    await user.type(neckInput, '38');
    await user.type(waistInput, '84');

    const applyBtn = screen.getByRole('button', { name: 'นำค่านี้ไปใช้' });
    await user.click(applyBtn);

    expect(screen.getByText(/สูตร: มวลไร้ไขมัน \(LBM\)/)).toBeInTheDocument();
  });

  it('เพิ่มอาหารในแท็บวันนี้ ลบพร้อม Undo และเพิ่มอาหารเองได้อย่างปลอดภัยจาก XSS', async () => {
    const user = userEvent.setup();
    window.location.hash = '#tracker';
    render(<App />);

    // เพิ่มอาหารจากคลังด้วยปุ่ม +
    await user.click(screen.getByRole('button', { name: 'เพิ่ม อกไก่นุ่ม 7-11 (ซองใหญ่)' }));
    const progressBar = screen.getByRole('progressbar');
    expect(progressBar).toHaveAttribute('aria-valuenow', '34');

    // ลบรายการอาหารแล้วกดเลิกทำ (Undo)
    await user.click(screen.getByRole('button', { name: 'ลบ อกไก่นุ่ม 7-11 (ซองใหญ่)' }));
    expect(progressBar).toHaveAttribute('aria-valuenow', '0');

    await user.click(screen.getByRole('button', { name: /เลิกทำ/ }));
    expect(progressBar).toHaveAttribute('aria-valuenow', '34');

    // เพิ่มอาหารเองที่มี XSS payload เพื่อตรวจว่า React escape เป็นข้อความธรรมดา และ Modal ต้องเรนเดอร์ผ่าน Portal ใน document.body
    await user.click(screen.getByRole('button', { name: 'เพิ่มอาหารเอง' }));
    const dialog = screen.getByRole('dialog');
    expect(dialog.parentElement).toBe(document.body);
    expect(document.body.style.overflow).toBe('hidden');
    await user.type(within(dialog).getByLabelText(/ชื่ออาหาร/), '<img src=x onerror=alert(1)>');
    await user.type(within(dialog).getByLabelText(/โปรตีน/), '20');
    await user.click(within(dialog).getByRole('button', { name: 'บันทึกอาหาร' }));

    expect(document.body.style.overflow).toBe('');
    expect(screen.getAllByText('<img src=x onerror=alert(1)>').length).toBeGreaterThan(0);
    expect(progressBar).toHaveAttribute('aria-valuenow', '54');
  });

  it('บันทึกชุดเมนูแนะนำทั้งชุดจากแท็บจัดมื้อเข้าวันนี้ได้', async () => {
    const user = userEvent.setup();
    window.location.hash = '#meals';
    render(<App />);

    expect(screen.getByText('เทียบเป้าหมายเป็นอาหารไทยจริง')).toBeInTheDocument();

    // กดสลับมุมมองเป็นต่อ 1 มื้อ
    await user.click(screen.getByRole('button', { name: 'ต่อ 1 มื้อ' }));
    expect(screen.getByText(/ต่อ 1 มื้อ \(จาก 3 มื้อ\)/)).toBeInTheDocument();

    // กดบันทึกชุดเมนูแรก (สายลดไขมัน)
    const addTemplateButtons = screen.getAllByRole('button', { name: 'บันทึกทั้งชุดเข้าวันนี้' });
    await user.click(addTemplateButtons[0]);

    expect(screen.getByRole('status')).toHaveTextContent(/บันทึกชุด/);

    // สลับไปแท็บวันนี้เพื่อตรวจว่ามีรายการเข้ามาแล้ว
    const navDesktop = screen.getByRole('navigation', { name: 'เมนูนำทางหลัก (เดสก์ท็อป)' });
    await user.click(within(navDesktop).getByRole('button', { name: 'วันนี้' }));
    expect(Number(screen.getByRole('progressbar').getAttribute('aria-valuenow'))).toBeGreaterThan(80);
  });

  it('รองรับนำเข้าไฟล์สำรอง JSON และเปิด PWA Install Modal ได้', async () => {
    const user = userEvent.setup();
    window.location.hash = '#profile';
    render(<App />);

    // เตรียมไฟล์สำรอง JSON ที่ถูกต้อง
    const sampleState = createDefaultAppState();
    sampleState.customFoods = [
      {
        id: 'custom-test-1',
        name: 'เวย์ถั่วลันเตาออร์แกนิก',
        category: 'plant',
        servingLabel: '1 สกู๊ป',
        proteinG: 24,
        calories: 120,
        tags: ['plant'],
        isCustom: true,
        approximate: true,
      },
    ];
    const backupJson = exportBackupJson(sampleState);
    const file = new File([backupJson], 'backup.json', { type: 'application/json' });
    Object.defineProperty(file, 'text', {
      value: () => Promise.resolve(backupJson),
    });

    const fileInput = screen.getByLabelText('เลือกไฟล์สำรองข้อมูล JSON');
    fireEvent.change(fileInput, { target: { files: [file] } });

    // ต้องแสดงตัวอย่างข้อมูลและปุ่มยืนยันก่อนผสานข้อมูล
    expect(await screen.findByText(/พบไฟล์สำรองพร้อมกู้คืน/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'ยืนยันผสานข้อมูล' }));

    expect(await screen.findByText(/กู้คืนข้อมูลสำเร็จ/)).toBeInTheDocument();

    // ทดสอบเปิดหน้าต่างแนะนำการติดตั้ง PWA และปิดด้วย Escape
    await user.click(screen.getByRole('button', { name: 'ดูวิธีติดตั้งบนเครื่องนี้' }));
    expect(screen.getByRole('dialog')).toHaveTextContent(/ติดตั้งแอปโปรตีนพอดี/);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('Regression: ปุ่มแชร์/คัดลอกในหน้าโปรไฟล์ไม่แสดงสำเร็จเท็จเมื่อ Clipboard ใช้งานไม่ได้', async () => {
    const user = userEvent.setup();
    window.location.hash = '#profile';
    const origClipboard = navigator.clipboard;
    const origShare = navigator.share;
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });

    try {
      render(<App />);
      await user.click(screen.getByRole('button', { name: /แชร์ \/ คัดลอกสรุป/ }));
      expect(screen.getByRole('status')).toHaveTextContent(/ไม่สามารถแชร์หรือคัดลอกข้อความได้/);
    } finally {
      Object.defineProperty(navigator, 'clipboard', { value: origClipboard, configurable: true });
      Object.defineProperty(navigator, 'share', { value: origShare, configurable: true });
    }
  });

  it('Regression: พิมพ์แก้น้ำหนักตรงๆ ได้ และเป้าโปรตีนวันนี้ใน #tracker ซิงค์ตาม #calculator ทันทีแม้มีรายการบันทึกแล้ว', async () => {
    const user = userEvent.setup();
    window.location.hash = '#tracker';
    render(<App />);

    // เพิ่มอาหาร 1 รายการในวันนี้ (เป้าเริ่มต้น 99 ก.)
    await user.click(screen.getByRole('button', { name: 'เพิ่ม อกไก่นุ่ม 7-11 (ซองใหญ่)' }));
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuemax', '99');

    // สลับกลับไปแท็บคำนวณ แล้วลบค่าน้ำหนักเดิมพิมพ์ '58' ตรงๆ
    const navDesktop = screen.getByRole('navigation', { name: 'เมนูนำทางหลัก (เดสก์ท็อป)' });
    await user.click(within(navDesktop).getByRole('button', { name: 'คำนวณ' }));
    const weightInput = screen.getByLabelText('น้ำหนัก');
    await user.clear(weightInput);
    await user.type(weightInput, '58');
    await user.tab();

    // 58 * 1.45 = 84.1 -> 84 ก./วัน
    expect(screen.getByTestId('protein-target-value')).toHaveTextContent('84');

    // กลับไปหน้าวันนี้ เป้าหมายต้องอัปเดตเป็น 84 ก. และรายการ 34 ก. ต้องยังอยู่ครบ
    await user.click(within(navDesktop).getByRole('button', { name: 'วันนี้' }));
    const pb = screen.getByRole('progressbar');
    expect(pb).toHaveAttribute('aria-valuemax', '84');
    expect(pb).toHaveAttribute('aria-valuenow', '34');
  });
});
