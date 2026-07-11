<div align="center">
  
# 📐 AlgoritmalarProje 
### Multi-Disciplinary Algorithm Visualizer

[![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Data Structures](https://img.shields.io/badge/Algorithms-Visualizer-10B981?style=for-the-badge)](https://github.com/Beraty14/AlgoritmalarProje)
[![Status](https://img.shields.io/badge/Status-Stable-10B981?style=for-the-badge)](https://github.com/Beraty14/AlgoritmalarProje)

*An interactive, browser-based educational platform designed to visualize complex computational algorithms and data structures in real-time.*

</div>

---

## ⚡ Overview
**AlgoritmalarProje** is a comprehensive visualization suite built to demystify computer science algorithms. By rendering sorting processes, graph traversals, and pathfinding logic in an intuitive graphical interface, this project serves as both a research tool for algorithmic complexity and an educational sandbox for software engineers.

## 🚀 Core Features
- **Real-Time Visualization**: Watch algorithms manipulate arrays, trees, and graphs frame-by-frame.
- **Pathfinding Modules**: Interactive grid maps demonstrating A* (A-Star), Dijkstra, BFS, and DFS with dynamic obstacle placement.
- **Sorting Sandboxes**: Compare the time-complexity and execution patterns of Quick Sort, Merge Sort, Heap Sort, and Bubble Sort.
- **Execution Controls**: Full control over the simulation with Play, Pause, Step-Forward, and dynamic execution speed adjustments.
- **Complexity Metrics**: Live counters displaying array access frequency, variable swaps, and active time complexity ($O(n \log n)$, $O(n^2)$).

## 🏗️ Architecture & Modules

```mermaid
graph LR
    A[User Interface / Controls] -->|Events| B(Simulation Engine)
    B --> C{Algorithm Injector}
    
    C -->|Sorting| D[Quick / Merge / Heap]
    C -->|Pathfinding| E[A* / Dijkstra]
    C -->|Graph| F[DFS / BFS]
    
    D --> G((Canvas Render))
    E --> G
    F --> G
    
    classDef core fill:#10B981,stroke:#fff,stroke-width:2px,color:#fff;
    class G core;
```

## ⚙️ Installation & Setup

1. **Clone the Repository**
   ```bash
   git clone https://github.com/Beraty14/AlgoritmalarProje.git
   cd AlgoritmalarProje
   ```

2. **Launch the Visualizer**
   This project runs entirely on client-side web technologies. Simply open `index.html` in your preferred modern web browser:
   ```bash
   # If using Live Server (Node.js)
   npx live-server .
   ```
   *Or just double-click `index.html`.*

3. **Usage**
   - Select an algorithm from the top navigation bar.
   - Adjust the dataset size and execution speed.
   - Click **Start** to watch the computational logic unfold.

## 🧠 Supported Algorithms
- **Sorting**: Bubble, Insertion, Selection, Merge, Quick, Heap
- **Pathfinding**: A* Search, Dijkstra's Shortest Path, Depth First Search, Breadth First Search

## 🛡️ License
Distributed under the MIT License. Developed by [Berat Yurtsever](https://github.com/Beraty14).
