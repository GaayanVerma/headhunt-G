import { type EmailMessage, resolveTransport } from "./transport";

export interface SendResult {
  /** False when the transport failed. The caller decides what to show. */
  delivered: boolean;
}

/** Never throws: the invitation row is already committed, so a dead provider must not 500 the caller. */
export async function sendEmail(message: EmailMessage): Promise<SendResult> {
  const transport = resolveTransport();
  try {
    await transport.send(message);
    return { delivered: true };
  } catch (error) {
    // Recipient address is logged; body is not.
    console.error(
      `[email] ${transport.name} transport failed for "${message.subject}" -> ${message.to}`,
      error,
    );
    return { delivered: false };
  }
}
