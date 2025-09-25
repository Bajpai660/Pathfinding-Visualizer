document.addEventListener('DOMContentLoaded', () => {
    // Grid dimensions
    const GRID_WIDTH = 50;
    const GRID_HEIGHT = 25;

    // DOM Elements
    const gridContainer = document.getElementById('grid-container');
    const startBtn = document.getElementById('start-btn');
    const resetBtn = document.getElementById('reset-btn');
    const mazeBtn = document.getElementById('maze-btn');
    const algoSelect = document.getElementById('algo-select');
    const clearPathBtn = document.getElementById('clear-path-btn');


    let grid = [];
    let startNode = { row: 12, col: 10 };
    let endNode = { row: 12, col: 40 };
    
    let isMouseDown = false;
    let isVisualizing = false;
    let draggedNode = null; // NEW: State variable to track if we're dragging 'start' or 'end'

    // --- Grid Creation ---
    function createGrid() {
        gridContainer.innerHTML = '';
        grid = [];
        for (let row = 0; row < GRID_HEIGHT; row++) {
            const currentRow = [];
            for (let col = 0; col < GRID_WIDTH; col++) {
                const cell = createCell(row, col);
                gridContainer.appendChild(cell);
                currentRow.push({
                    element: cell,
                    row,
                    col,
                    isStart: row === startNode.row && col === startNode.col,
                    isEnd: row === endNode.row && col === endNode.col,
                    isWall: false,
                    isVisited: false,
                    previousNode: null,
                    g: Infinity, h: 0, f: Infinity,
                });
            }
            grid.push(currentRow);
        }
    }

    function createCell(row, col) {
        const cell = document.createElement('div');
        cell.classList.add('cell');
        cell.id = `cell-${row}-${col}`;
        
        if (row === startNode.row && col === startNode.col) cell.classList.add('start');
        else if (row === endNode.row && col === endNode.col) cell.classList.add('end');

        // --- MODIFIED: Event Listeners for Dragging Nodes & Drawing Walls ---
        cell.addEventListener('mousedown', (e) => {
            e.preventDefault();
            if (isVisualizing) return;

            const node = grid[row][col];
            if (node.isStart) {
                draggedNode = 'start';
            } else if (node.isEnd) {
                draggedNode = 'end';
            } else {
                isMouseDown = true;
                toggleWall(row, col);
            }
        });
        
        cell.addEventListener('mouseenter', () => {
            if (isVisualizing) return;
            if (draggedNode === 'start') {
                moveStartNode(row, col);
            } else if (draggedNode === 'end') {
                moveEndNode(row, col);
            } else if (isMouseDown) {
                toggleWall(row, col);
            }
        });
        
        return cell;
    }

    // MODIFIED: Add draggedNode reset to the global mouseup listener
    document.addEventListener('mouseup', () => {
        isMouseDown = false;
        draggedNode = null;
    });

    // --- NEW: Functions to handle moving start/end nodes ---
    function moveStartNode(newRow, newCol) {
        const targetNode = grid[newRow][newCol];
        if (targetNode.isEnd || targetNode.isWall) return;

        // Clear old start node
        const oldNode = grid[startNode.row][startNode.col];
        oldNode.isStart = false;
        oldNode.element.classList.remove('start');

        // Set new start node
        targetNode.isStart = true;
        targetNode.element.classList.add('start');
        startNode = { row: newRow, col: newCol };
    }

    function moveEndNode(newRow, newCol) {
        const targetNode = grid[newRow][newCol];
        if (targetNode.isStart || targetNode.isWall) return;

        // Clear old end node
        const oldNode = grid[endNode.row][endNode.col];
        oldNode.isEnd = false;
        oldNode.element.classList.remove('end');

        // Set new end node
        targetNode.isEnd = true;
        targetNode.element.classList.add('end');
        endNode = { row: newRow, col: newCol };
    }

    function toggleWall(row, col) {
        const node = grid[row][col];
        if (node.isStart || node.isEnd) return;
        node.isWall = !node.isWall;
        node.element.classList.toggle('wall', node.isWall);
    }
    
    // --- Algorithm Visualization (No Changes Below This Line)---
    async function visualizeAlgorithm() {
        if (isVisualizing) return;
        isVisualizing = true;
        clearPath();
        const algorithm = algoSelect.value;
        let pathFound;
        if (algorithm === 'bfs') pathFound = await bfs();
        else if (algorithm === 'astar') pathFound = await astar();
        if (pathFound) await drawPath();
        isVisualizing = false;
    }

    async function bfs() {
        const queue = [grid[startNode.row][startNode.col]];
        grid[startNode.row][startNode.col].isVisited = true;
        while (queue.length > 0) {
            const currentNode = queue.shift();
            if (currentNode.isEnd) return true;
            if (!currentNode.isStart) {
                currentNode.element.classList.add('visited');
                await sleep(5);
            }
            const neighbors = getNeighbors(currentNode);
            for (const neighbor of neighbors) {
                if (!neighbor.isVisited && !neighbor.isWall) {
                    neighbor.isVisited = true;
                    neighbor.previousNode = currentNode;
                    queue.push(neighbor);
                }
            }
        }
        return false;
    }

    async function astar() {
        const openSet = [grid[startNode.row][startNode.col]];
        const start = grid[startNode.row][startNode.col];
        start.g = 0;
        start.h = heuristic(start, grid[endNode.row][endNode.col]);
        start.f = start.g + start.h;
        while(openSet.length > 0) {
            let lowestIndex = 0;
            for(let i = 1; i < openSet.length; i++) {
                if(openSet[i].f < openSet[lowestIndex].f) lowestIndex = i;
            }
            let currentNode = openSet[lowestIndex];
            if(currentNode.isEnd) return true;
            openSet.splice(lowestIndex, 1);
            currentNode.isVisited = true;
            if (!currentNode.isStart) {
                currentNode.element.classList.add('visited');
                await sleep(5);
            }
            const neighbors = getNeighbors(currentNode);
            for (const neighbor of neighbors) {
                if (!neighbor.isVisited && !neighbor.isWall) {
                    let tempG = currentNode.g + 1;
                    if (tempG < neighbor.g) {
                        neighbor.previousNode = currentNode;
                        neighbor.g = tempG;
                        neighbor.h = heuristic(neighbor, grid[endNode.row][endNode.col]);
                        neighbor.f = neighbor.g + neighbor.h;
                        if (!openSet.includes(neighbor)) openSet.push(neighbor);
                    }
                }
            }
        }
        return false;
    }

    function heuristic(a, b) {
        return Math.abs(a.row - b.row) + Math.abs(a.col - b.col);
    }
    
    async function generateMaze() {
        if (isVisualizing) return;
        isVisualizing = true;
        resetBoard(true);
        const stack = [];
        const startMazeNode = grid[1][1];
        startMazeNode.isWall = false;
        startMazeNode.element.classList.remove('wall');
        stack.push(startMazeNode);
        while (stack.length > 0) {
            const current = stack[stack.length - 1];
            const neighbors = getMazeNeighbors(current);
            if (neighbors.length > 0) {
                const randomNeighbor = neighbors[Math.floor(Math.random() * neighbors.length)];
                const wallToRemoveRow = (current.row + randomNeighbor.row) / 2;
                const wallToRemoveCol = (current.col + randomNeighbor.col) / 2;
                grid[wallToRemoveRow][wallToRemoveCol].isWall = false;
                grid[wallToRemoveRow][wallToRemoveCol].element.classList.remove('wall');
                randomNeighbor.isWall = false;
                randomNeighbor.element.classList.remove('wall');
                stack.push(randomNeighbor);
                await sleep(10);
            } else {
                stack.pop();
            }
        }
        isVisualizing = false;
    }

    function getMazeNeighbors(node) {
        const neighbors = [];
        const { row, col } = node;
        if (row > 1 && grid[row - 2][col].isWall) neighbors.push(grid[row - 2][col]);
        if (row < GRID_HEIGHT - 2 && grid[row + 2][col].isWall) neighbors.push(grid[row + 2][col]);
        if (col > 1 && grid[row][col - 2].isWall) neighbors.push(grid[row][col - 2]);
        if (col < GRID_WIDTH - 2 && grid[row][col + 2].isWall) neighbors.push(grid[row][col + 2]);
        return neighbors;
    }

    function getNeighbors(node) {
        const neighbors = [];
        const { row, col } = node;
        if (row > 0) neighbors.push(grid[row - 1][col]);
        if (row < GRID_HEIGHT - 1) neighbors.push(grid[row + 1][col]);
        if (col > 0) neighbors.push(grid[row][col - 1]);
        if (col < GRID_WIDTH - 1) neighbors.push(grid[row][col + 1]);
        return neighbors;
    }

    async function drawPath() {
        let path = [];
        let currentNode = grid[endNode.row][endNode.col].previousNode;
        while (currentNode !== null && !currentNode.isStart) {
            path.unshift(currentNode);
            currentNode = currentNode.previousNode;
        }
        for(let node of path) {
            node.element.classList.add('path');
            await sleep(20);
        }
    }

    function resetBoard(fillWithWalls = false) {
        if(isVisualizing) return;
        for (let row = 0; row < GRID_HEIGHT; row++) {
            for (let col = 0; col < GRID_WIDTH; col++) {
                const node = grid[row][col];
                node.isWall = fillWithWalls && !node.isStart && !node.isEnd;
                node.isVisited = false;
                node.previousNode = null;
                node.g = Infinity; node.h = 0; node.f = Infinity;
                node.element.className = 'cell';
                if (node.isStart) node.element.classList.add('start');
                else if (node.isEnd) node.element.classList.add('end');
                else if (node.isWall) node.element.classList.add('wall');
            }
        }
    }

    function clearPath() {
        if(isVisualizing) return;
        for (let row = 0; row < GRID_HEIGHT; row++) {
            for (let col = 0; col < GRID_WIDTH; col++) {
                const node = grid[row][col];
                node.isVisited = false;
                node.previousNode = null;
                node.g = Infinity; node.h = 0; node.f = Infinity;
                if(!node.isStart && !node.isEnd && !node.isWall) {
                    node.element.classList.remove('visited', 'path');
                }
            }
        }
    }

    function sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    // --- Initial Setup & Button Event Listeners ---
    createGrid();
    startBtn.addEventListener('click', visualizeAlgorithm);
    resetBtn.addEventListener('click', () => resetBoard(false));
    mazeBtn.addEventListener('click', generateMaze);
    clearPathBtn.addEventListener('click', clearPath);
});