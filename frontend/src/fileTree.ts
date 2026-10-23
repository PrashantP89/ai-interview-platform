export type FileTreeNode = {
  name: string
  path: string
  children?: FileTreeNode[]
}

export function buildFileTree(paths: string[]): FileTreeNode[] {
  const roots: FileTreeNode[] = []
  for (const path of paths) {
    const segments = path.split('/')
    let siblings = roots
    for (let index = 0; index < segments.length; index++) {
      const name = segments[index]
      const nodePath = segments.slice(0, index + 1).join('/')
      let node = siblings.find((item) => item.path === nodePath)
      if (!node) {
        node = { name, path: nodePath }
        if (index < segments.length - 1) node.children = []
        siblings.push(node)
      }
      if (node.children) siblings = node.children
    }
  }

  function sort(nodes: FileTreeNode[]) {
    nodes.sort((a, b) => Number(Boolean(b.children)) - Number(Boolean(a.children))
      || a.name.localeCompare(b.name))
    nodes.forEach((node) => { if (node.children) sort(node.children) })
  }
  sort(roots)
  return roots
}
