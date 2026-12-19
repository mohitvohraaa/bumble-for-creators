/**
 * How codes reach people. Swap the implementation without touching the rest
 * of auth: today a console logger for development, later an SMS or WhatsApp
 * provider (2Factor, MSG91…) chosen by the OTP_SENDER setting.
 */
import { maskPhone } from './phone.ts';

export interface OtpSender {
  send(phoneE164: string, code: string): Promise<void>;
}

/** Development only (config refuses it in production): prints the code to the server log. */
export class ConsoleOtpSender implements OtpSender {
  async send(phoneE164: string, code: string) {
    console.log(JSON.stringify({ level: 'info', msg: 'DEV OTP (not sent)', phone: maskPhone(phoneE164), code }));
  }
}

/** Collects codes in memory, for tests. */
export class MemoryOtpSender implements OtpSender {
  readonly sent: { phone: string; code: string }[] = [];
  async send(phone: string, code: string) {
    this.sent.push({ phone, code });
  }
  lastCodeFor(phone: string) {
    return [...this.sent].reverse().find((s) => s.phone === phone)?.code;
  }
}
