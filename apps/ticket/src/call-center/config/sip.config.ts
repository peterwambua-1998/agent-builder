import { registerAs } from "@nestjs/config";

export const sipConfig = registerAs('sip', () => {
  const sipHost = process.env.SIP_HOST || 'asterisk.kodensolutions.com';
  const sipDomain = process.env.SIP_DOMAIN || 'asterisk.kodensolutions.com';

  return {
    uri: process.env.SIP_URI || `sip:koden@${sipDomain}`,
    ws: process.env.SIP_WS || `ws://${sipHost}:8089/ws`,
    username: process.env.SIP_USERNAME || 'koden',
    password: process.env.SIP_PASSWORD || 'koden$321',
    turn: {
      urls: [
        'stun:stun.l.google.com:19302',
        'stun:stun1.l.google.com:19302',
        `turn:${sipHost}:3478?transport=udp`,
        `turn:${sipHost}:3478?transport=tcp`
      ],
      username: process.env.TURN_USERNAME || 'dmk',
      credential: process.env.TURN_CRED || 'nedoK^522o#'
    },
    transportOptions: {
      server: process.env.SIP_WS || `ws://${sipHost}:8089/ws`,
      maxReconnectionAttempts: 5,
      reconnectionTimeout: 4, // seconds
      connectionTimeout: 10,  // seconds
    },
    sessionDescriptionHandlerFactoryOptions: {
      peerConnectionOptions: {
        rtcConfiguration: {
          iceServers: [
            { urls: ['stun:stun.l.google.com:19302'] },
            { urls: ['stun:stun1.l.google.com:19302'] },
            {
              urls: [
                `turn:${sipHost}:3478?transport=udp`,
                `turn:${sipHost}:3478?transport=tcp`
              ],
              username: process.env.TURN_USERNAME || 'dmk',
              credential: process.env.TURN_CRED || 'nedoK^522o#'
            }
          ],
          iceCandidatePoolSize: 10,
          bundlePolicy: 'max-bundle',
          rtcpMuxPolicy: 'require'
        }
      },
      constraints: {
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: false
      }
    },
    contactParams: { transport: 'ws' },
    userAgentString: 'CallCenter/1.0.0',
    hackWssInTransport: false,
    logBuiltinEnabled: true,
    logLevel: 'debug'
  };
});
