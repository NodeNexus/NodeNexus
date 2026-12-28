// pins.mjs: what stands next to the pins of the board. Change a line, and the picture draws itself again.
//
//   name   on the coloured label
//   used   what the skill is connected to, up to about 30 letters
//   logo   a file name from https://simpleicons.org, without .svg (leave it out if there is none)

export const GROUPS = {
  power:    { label: 'power',         color: '#C93C37', ink: '#FFFFFF' },
  ground:   { label: 'ground',        color: '#30363D', ink: '#FFFFFF' },
  firmware: { label: 'firmware',      color: '#2B6CB0', ink: '#FFFFFF' },
  board:    { label: 'boards',        color: '#BF5420', ink: '#FFFFFF' },
  bus:      { label: 'buses',         color: '#E5BC3F', ink: '#1F2328' },
  ai:       { label: 'AI and vision', color: '#9D3F7B', ink: '#FFFFFF' },
  app:      { label: 'apps and web',  color: '#4A6275', ink: '#FFFFFF' },
};

export const LEFT = [
  { group: 'power',    name: 'VIN',          used: 'B.Tech CSE (AI & ML), 2028' },
  { group: 'ground',   name: 'GND',          used: 'Nagpur, India' },
  { group: 'firmware', name: 'C, C++',       used: 'PocketOS, smart door locks', logo: 'cplusplus' },
  { group: 'firmware', name: 'FreeRTOS',     used: 'background tasks in PocketOS' },
  { group: 'board',    name: 'ESP32',        used: 'cat feeder, energy meter', logo: 'espressif' },
  { group: 'board',    name: 'Arduino',      used: 'robots, RFID attendance', logo: 'arduino' },
  { group: 'board',    name: 'Raspberry Pi', used: 'home server, run from PiPilot', logo: 'raspberrypi' },
  { group: 'bus',      name: 'SPI',          used: 'display, SD card, RFID reader' },
  { group: 'bus',      name: 'I²C',          used: 'BME280, MPU6050, DS3231' },
  { group: 'bus',      name: 'UART',         used: 'fingerprint reader, HC-05' },
  { group: 'bus',      name: 'LoRa',         used: 'farm monitoring, patent filed' },
];

export const RIGHT = [
  { group: 'ai',  name: 'Python',       used: 'machine monitor, StreetEats', logo: 'python' },
  { group: 'ai',  name: 'PyTorch',      used: 'thermal images of machines', logo: 'pytorch' },
  { group: 'ai',  name: 'OpenCV',       used: 'thermal video, VisionNav UGV', logo: 'opencv' },
  { group: 'ai',  name: 'scikit-learn', used: 'hears 41 of 42 bad bearings', logo: 'scikitlearn' },
  { group: 'ai',  name: 'CrewAI',       used: 'AMD Developer Hackathon', logo: 'crewai' },
  { group: 'app', name: 'Kotlin',       used: 'PiPilot, BuckMe', logo: 'kotlin' },
  { group: 'app', name: 'Rust',         used: 'WhatNode, a WhatsApp client', logo: 'rust' },
  { group: 'app', name: 'TypeScript',   used: 'my portfolio, VNAV-Pi-Server', logo: 'typescript' },
  { group: 'app', name: 'JavaScript',   used: 'SBETS, MinecraftBot', logo: 'javascript' },
  { group: 'app', name: 'Node.js',      used: 'the agent behind PiPilot', logo: 'nodedotjs' },
  { group: 'app', name: 'SQL',          used: 'StreetEats, TrackJack', logo: 'sqlite' },
];
