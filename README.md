# 3D Printability Benchmark & Watertight STL CLI (`fix3dstl`)

Open dataset & zero-dependency CLI measuring real slicer failure rates across **80 AI-generated 3D meshes** (Meshy, Tripo, Hunyuan3D, Bambu MakerLab) plus classic graphics entities (**3DBenchy**, **Stanford Bunny**, **Utah Teapot**).

## Key Findings (2026 Lab Audit)
| Upstream Platform | Sample Size | Non-Manifold Failures | Thin-Wall (<1.2mm) | Bambu Auto-Fix Wipes Paint | Avg AMS Poop (Before → After) |
|---|---:|---:|---:|---|---|
| Meshy 7.1 / 7.5 | 20 | 65% | 55% | Yes (100%) | 76% → 24% |
| Tripo H3.5 / v3.1 | 20 | 45% | 60% | Yes (100%) | 71% → 22% |
| Hunyuan 3D 3.6 | 20 | 70% | 50% | Yes (100%) | 79% → 26% |
| Bambu MakerLab AI | 20 | 60% | 65% | Yes (95%) | 68% → 21% |

## Quick CLI Usage (Zero Dependencies)
```bash
# Check Binary STL watertight edges & Tinkercad 25MB/300K limits locally
python3 scripts/verify_stl_watertight.py ./model.stl
node cli/fix3dstl.mjs inspect ./model.stl
```

## Full Interactive Web Lab & Remote MCP
- Live browser preflight & STL Reducer (0 upload): https://fix3dstl.com/reduce-stl-size
- Color-preserving Bambu AMS `.3MF` repair: https://fix3dstl.com/fix-stl-for-bambu-studio
- Full benchmark JSON/CSV & classic entity tests: https://fix3dstl.com/benchmarks
- Streamable HTTP MCP (`/mcp`, 5 deterministic 0-GPU tools): https://fix3dstl.com/guides/mcp
