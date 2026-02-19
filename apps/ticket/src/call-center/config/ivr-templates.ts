// config/ivr-templates.ts
import { IVRNode, IVRConnection, IVRNodeType, IVRActionType } from '../models/ivr-flow.model';

export const IVR_TEMPLATES = {
    basicSupport: {
        name: 'Basic Support Menu',
        description: 'Simple support menu with Sales, Support, and Billing options',
        category: 'support',
        nodes: [
            {
                id: 'welcome',
                type: IVRNodeType.MESSAGE,
                label: 'Welcome Message',
                position: { x: 100, y: 100 },
                config: {
                    textToSpeech: 'Thank you for calling. Please listen carefully to the following options.',
                    voice: 'female' as const,
                    language: 'en-US'
                }
            },
            {
                id: 'main-menu',
                type: IVRNodeType.MENU,
                label: 'Main Menu',
                position: { x: 100, y: 250 },
                config: {
                    textToSpeech: 'Press 1 for Sales, Press 2 for Support, Press 3 for Billing, or Press 0 for Operator',
                    timeout: 10,
                    retries: 3,
                    maxDigits: 1
                },
                options: {
                    '1': { label: 'Sales', action: IVRActionType.TRANSFER, target: 'sales-transfer' },
                    '2': { label: 'Support', action: IVRActionType.QUEUE, target: 'support-queue' },
                    '3': { label: 'Billing', action: IVRActionType.TRANSFER, target: 'billing-transfer' },
                    '0': { label: 'Operator', action: IVRActionType.TRANSFER, target: 'operator-transfer' }
                }
            },
            {
                id: 'sales-transfer',
                type: IVRNodeType.TRANSFER,
                label: 'Transfer to Sales',
                position: { x: 400, y: 150 },
                config: {
                    textToSpeech: 'Transferring you to our Sales department. Please hold.',
                    transferNumber: 'sales-extension'
                }
            },
            {
                id: 'support-queue',
                type: IVRNodeType.QUEUE,
                label: 'Support Queue',
                position: { x: 400, y: 250 },
                config: {
                    textToSpeech: 'All our support agents are currently busy. Please hold and your call will be answered in the order it was received.'
                }
            },
            {
                id: 'billing-transfer',
                type: IVRNodeType.TRANSFER,
                label: 'Transfer to Billing',
                position: { x: 400, y: 350 },
                config: {
                    textToSpeech: 'Connecting you to our Billing department.',
                    transferNumber: 'billing-extension'
                }
            },
            {
                id: 'operator-transfer',
                type: IVRNodeType.TRANSFER,
                label: 'Transfer to Operator',
                position: { x: 400, y: 450 },
                config: {
                    transferNumber: 'operator'
                }
            }
        ] as IVRNode[],
        connections: [
            { id: 'c1', source: 'welcome', target: 'main-menu' },
            { id: 'c2', source: 'main-menu', target: 'sales-transfer', sourceHandle: '1' },
            { id: 'c3', source: 'main-menu', target: 'support-queue', sourceHandle: '2' },
            { id: 'c4', source: 'main-menu', target: 'billing-transfer', sourceHandle: '3' },
            { id: 'c5', source: 'main-menu', target: 'operator-transfer', sourceHandle: '0' }
        ] as IVRConnection[],
        entryPoint: 'welcome'
    },

    callbackQueue: {
        name: 'Callback Queue',
        description: 'Offer callback option when queue is busy',
        category: 'queue',
        nodes: [
            {
                id: 'welcome',
                type: IVRNodeType.MESSAGE,
                label: 'Welcome',
                position: { x: 100, y: 100 },
                config: {
                    textToSpeech: 'Thank you for calling.',
                    voice: 'female' as const
                }
            },
            {
                id: 'queue-check',
                type: IVRNodeType.MENU,
                label: 'Queue or Callback',
                position: { x: 100, y: 250 },
                config: {
                    textToSpeech: 'All agents are currently busy. Press 1 to hold, or press 2 to request a callback.',
                    timeout: 10,
                    retries: 2,
                    maxDigits: 1
                },
                options: {
                    '1': { label: 'Hold', action: IVRActionType.QUEUE, target: 'queue' },
                    '2': { label: 'Callback', action: IVRActionType.CALLBACK, target: 'callback' }
                }
            },
            {
                id: 'queue',
                type: IVRNodeType.QUEUE,
                label: 'Wait in Queue',
                position: { x: 400, y: 150 },
                config: {
                    textToSpeech: 'Please hold. Your call is important to us.'
                }
            },
            {
                id: 'callback',
                type: IVRNodeType.CALLBACK,
                label: 'Request Callback',
                position: { x: 400, y: 350 },
                config: {
                    textToSpeech: 'Thank you. We will call you back as soon as an agent is available. Goodbye.'
                }
            }
        ] as IVRNode[],
        connections: [
            { id: 'c1', source: 'welcome', target: 'queue-check' },
            { id: 'c2', source: 'queue-check', target: 'queue', sourceHandle: '1' },
            { id: 'c3', source: 'queue-check', target: 'callback', sourceHandle: '2' }
        ] as IVRConnection[],
        entryPoint: 'welcome'
    },

    businessHours: {
        name: 'Business Hours Routing',
        description: 'Route calls based on business hours',
        category: 'hours',
        nodes: [
            {
                id: 'welcome',
                type: IVRNodeType.MESSAGE,
                label: 'Welcome',
                position: { x: 100, y: 100 },
                config: {
                    textToSpeech: 'Thank you for calling.',
                    voice: 'female' as const
                }
            },
            {
                id: 'hours-check',
                type: IVRNodeType.HOURS_CHECK,
                label: 'Check Business Hours',
                position: { x: 100, y: 250 },
                config: {
                    businessHours: {
                        monday: { start: '09:00', end: '17:00', enabled: true },
                        tuesday: { start: '09:00', end: '17:00', enabled: true },
                        wednesday: { start: '09:00', end: '17:00', enabled: true },
                        thursday: { start: '09:00', end: '17:00', enabled: true },
                        friday: { start: '09:00', end: '17:00', enabled: true },
                        saturday: { start: '10:00', end: '14:00', enabled: true },
                        sunday: { start: '00:00', end: '00:00', enabled: false }
                    },
                    holidays: []
                },
                options: {
                    'open': { label: 'Open', action: IVRActionType.GOTO, target: 'business-menu' },
                    'closed': { label: 'Closed', action: IVRActionType.GOTO, target: 'closed-message' }
                }
            },
            {
                id: 'business-menu',
                type: IVRNodeType.MENU,
                label: 'Business Hours Menu',
                position: { x: 400, y: 150 },
                config: {
                    textToSpeech: 'Press 1 for Sales, Press 2 for Support.',
                    timeout: 10,
                    retries: 3,
                    maxDigits: 1
                },
                options: {
                    '1': { label: 'Sales', action: IVRActionType.QUEUE, target: 'sales-queue' },
                    '2': { label: 'Support', action: IVRActionType.QUEUE, target: 'support-queue' }
                }
            },
            {
                id: 'closed-message',
                type: IVRNodeType.MESSAGE,
                label: 'Closed Message',
                position: { x: 400, y: 350 },
                config: {
                    textToSpeech: 'We are currently closed. Our business hours are Monday to Friday, 9 AM to 5 PM, and Saturday 10 AM to 2 PM. Please call back during business hours or leave a message after the tone.',
                }
            },
            {
                id: 'voicemail',
                type: IVRNodeType.VOICEMAIL,
                label: 'Voicemail',
                position: { x: 700, y: 350 },
                config: {
                    textToSpeech: 'Please leave your message after the beep.'
                }
            },
            {
                id: 'sales-queue',
                type: IVRNodeType.QUEUE,
                label: 'Sales Queue',
                position: { x: 700, y: 100 },
                config: {}
            },
            {
                id: 'support-queue',
                type: IVRNodeType.QUEUE,
                label: 'Support Queue',
                position: { x: 700, y: 200 },
                config: {}
            }
        ] as IVRNode[],
        connections: [
            { id: 'c1', source: 'welcome', target: 'hours-check' },
            { id: 'c2', source: 'hours-check', target: 'business-menu', sourceHandle: 'open', label: 'Open' },
            { id: 'c3', source: 'hours-check', target: 'closed-message', sourceHandle: 'closed', label: 'Closed' },
            { id: 'c4', source: 'business-menu', target: 'sales-queue', sourceHandle: '1' },
            { id: 'c5', source: 'business-menu', target: 'support-queue', sourceHandle: '2' },
            { id: 'c6', source: 'closed-message', target: 'voicemail' }
        ] as IVRConnection[],
        entryPoint: 'welcome'
    },

    multiLevel: {
        name: 'Multi-Level Support',
        description: 'Advanced support menu with department sub-menus',
        category: 'support',
        nodes: [
            {
                id: 'welcome',
                type: IVRNodeType.MESSAGE,
                label: 'Welcome',
                position: { x: 100, y: 100 },
                config: {
                    textToSpeech: 'Welcome to our support center.',
                    voice: 'female' as const
                }
            },
            {
                id: 'main-menu',
                type: IVRNodeType.MENU,
                label: 'Main Menu',
                position: { x: 100, y: 250 },
                config: {
                    textToSpeech: 'For Technical Support, press 1. For Billing, press 2. For General Inquiries, press 3.',
                    timeout: 10,
                    retries: 3,
                    maxDigits: 1
                },
                options: {
                    '1': { label: 'Technical', action: IVRActionType.GOTO, target: 'tech-menu' },
                    '2': { label: 'Billing', action: IVRActionType.QUEUE, target: 'billing-queue' },
                    '3': { label: 'General', action: IVRActionType.QUEUE, target: 'general-queue' }
                }
            },
            {
                id: 'tech-menu',
                type: IVRNodeType.MENU,
                label: 'Technical Support Menu',
                position: { x: 400, y: 150 },
                config: {
                    textToSpeech: 'For Software issues, press 1. For Hardware issues, press 2. For Network issues, press 3.',
                    timeout: 10,
                    retries: 2,
                    maxDigits: 1
                },
                options: {
                    '1': { label: 'Software', action: IVRActionType.QUEUE, target: 'software-queue' },
                    '2': { label: 'Hardware', action: IVRActionType.QUEUE, target: 'hardware-queue' },
                    '3': { label: 'Network', action: IVRActionType.QUEUE, target: 'network-queue' }
                }
            },
            {
                id: 'software-queue',
                type: IVRNodeType.QUEUE,
                label: 'Software Support',
                position: { x: 700, y: 50 },
                config: {}
            },
            {
                id: 'hardware-queue',
                type: IVRNodeType.QUEUE,
                label: 'Hardware Support',
                position: { x: 700, y: 150 },
                config: {}
            },
            {
                id: 'network-queue',
                type: IVRNodeType.QUEUE,
                label: 'Network Support',
                position: { x: 700, y: 250 },
                config: {}
            },
            {
                id: 'billing-queue',
                type: IVRNodeType.QUEUE,
                label: 'Billing Queue',
                position: { x: 400, y: 350 },
                config: {}
            },
            {
                id: 'general-queue',
                type: IVRNodeType.QUEUE,
                label: 'General Queue',
                position: { x: 400, y: 450 },
                config: {}
            }
        ] as IVRNode[],
        connections: [
            { id: 'c1', source: 'welcome', target: 'main-menu' },
            { id: 'c2', source: 'main-menu', target: 'tech-menu', sourceHandle: '1' },
            { id: 'c3', source: 'main-menu', target: 'billing-queue', sourceHandle: '2' },
            { id: 'c4', source: 'main-menu', target: 'general-queue', sourceHandle: '3' },
            { id: 'c5', source: 'tech-menu', target: 'software-queue', sourceHandle: '1' },
            { id: 'c6', source: 'tech-menu', target: 'hardware-queue', sourceHandle: '2' },
            { id: 'c7', source: 'tech-menu', target: 'network-queue', sourceHandle: '3' }
        ] as IVRConnection[],
        entryPoint: 'welcome'
    }
};

export const getTemplateByName = (name: string) => {
    return Object.values(IVR_TEMPLATES).find(t => t.name === name);
};

export const getTemplateByKey = (key: string) => {
    return IVR_TEMPLATES[key as keyof typeof IVR_TEMPLATES];
};

export const getAllTemplates = () => {
    return Object.entries(IVR_TEMPLATES).map(([key, template]) => ({
        ...template,
        key, 
        displayName: template.name 
    }));
};

export const getTemplatesByCategory = (category: string) => {
    return Object.entries(IVR_TEMPLATES)
        .filter(([_, template]) => template.category === category)
        .map(([key, template]) => ({
            ...template,
            key,
            displayName: template.name
        }));
};