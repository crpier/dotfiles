import sys, random
from pathlib import Path
model, script, out = map(Path, sys.argv[1:4])
if out.exists(): raise SystemExit('Choose a fresh take path')
text = script.read_text().strip()
if not text: raise SystemExit('Empty script')
style = sys.argv[4] if len(sys.argv)>4 else ('Contemporary London English, low warm slightly gravelly baritone. Speak directly to a friend, brisk and relaxed. Short vowels, dry humour, subtle changes of energy. No drawl.')
import torch, numpy as np, soundfile as sf
from qwen_tts import Qwen3TTSModel
engine=Qwen3TTSModel.from_pretrained(str(model),device_map='cuda:0',dtype=torch.bfloat16,attn_implementation='sdpa')
torch.manual_seed(51); random.seed(51); np.random.seed(51)
with torch.inference_mode():
    data,sr=engine.generate_voice_design(text=text,language='English',max_new_tokens=max(530,len(text.split())*10),instruct=style)
with out.open('xb') as f: sf.write(f,data[0],sr,format='WAV')
print(f'{len(data[0])/sr:.2f} seconds')
