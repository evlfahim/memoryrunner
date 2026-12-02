// MemoryRunner entry point — wires the UI shell to the core engine.
import './ui/style.css';

const canvas = document.getElementById('game') as HTMLCanvasElement | null;
console.log('MemoryRunner boot', canvas ? 'canvas found' : 'canvas missing');
