import { SendEmailCommand, SESv2Client } from "@aws-sdk/client-sesv2";
import { awsCredentials } from "@/lib/aws-credentials";
import { env } from "@/lib/env";

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface EmailTransport {
  /** Identifies the transport in logs — "ses" or "console". */
  readonly name: string;
  /** Throws on failure; `sendEmail()` is what turns that into a result. */
  send(message: EmailMessage): Promise<void>;
}

/** Dev transport: prints the message and link to stdout, so no SES identity or sandbox exit is needed. */
export function consoleTransport(): EmailTransport {
  return {
    name: "console",
    async send(message) {
      console.info(
        [
          "",
          "─── email (console transport) ──────────────────────────────",
          `To:      ${message.to}`,
          `Subject: ${message.subject}`,
          "",
          message.text,
          "────────────────────────────────────────────────────────────",
          "",
        ].join("\n"),
      );
    },
  };
}

/** SES v2, credentials from the same provider as the Data API and S3 clients. */
export function sesTransport(): EmailTransport {
  const client = new SESv2Client({
    region: env.SES_REGION ?? env.AWS_REGION,
    credentials: awsCredentials(),
  });

  return {
    name: "ses",
    async send(message) {
      await client.send(
        new SendEmailCommand({
          // Validated at boot: EMAIL_FROM is required when EMAIL_TRANSPORT=ses.
          FromEmailAddress: env.EMAIL_FROM,
          Destination: { ToAddresses: [message.to] },
          ReplyToAddresses: env.EMAIL_REPLY_TO ? [env.EMAIL_REPLY_TO] : undefined,
          Content: {
            Simple: {
              Subject: { Data: message.subject, Charset: "UTF-8" },
              Body: {
                Html: { Data: message.html, Charset: "UTF-8" },
                Text: { Data: message.text, Charset: "UTF-8" },
              },
            },
          },
        }),
      );
    },
  };
}

let cached: EmailTransport | undefined;

/** The configured transport, built once per process. */
export function resolveTransport(): EmailTransport {
  cached ??= env.EMAIL_TRANSPORT === "ses" ? sesTransport() : consoleTransport();
  return cached;
}
