import { bookPoint } from './book-light.ts'
import { seededRandom } from './random.ts'

// Chỉnh lời nhắn Noel tại đây. Mỗi phần tử là một dòng trên kính hoặc một đoạn trong thư.
export const GLASS_OPENING = ['Noel tới trễ rồi,', 'tại tuyết làm kẹt xe...']
export const GLASS_GREETING = ['Xin chàoo,', 'giáng sinh năm nay', 'có lạnh không?']
export const LETTER = [
  'Hi, anh xin lỗi vì bận việc nên không đưa em đi chơi được như mọi người. Anh biết em buồn với tủi thân nên mình hẹn hôm khác đi chơi bù lại nha.',
  'Mới đó mà đã cuối năm, cũng hơn nửa năm từ lúc mình quen nhau, anh biết bản thân có nhiều điểm thiếu sót cũng như nhiều lần làm em buồn, cũng rất cảm ơn em vì mỗi lần như vậy, em đều hiểu và bỏ qua cho anh. Anh sẽ cố để em không phải buồn nhiều nữa.',
  'Gặp được em là chuyện vui trong đời anh, dù mình khác nhau nhiều chỗ nhưng anh biết chỉ cần không từ bỏ, anh sẽ để từ từ hiểu em hơn, và rằng em cũng vậy. Anh muốn năm sau và sau sau nữa vẫn sẽ cùng em đón giáng sinh.',
]
export const LETTER_ENDING = 'Giáng sinh vui vẻ nha, em bé iu của anh!!'

/** Vị trí hai quả châu so với gốc cây, tính theo chiều cao cây. */
export const BAUBLES = [
  { image: 'assets/img/memory-01.webp', x: -0.2, up: 0.33 },
  { image: 'assets/img/memory-03.webp', x: 0.22, up: 0.17 },
]

export type TreeBox = { x: number; y: number; height: number }

export const baubleRadius = (tree: TreeBox) => Math.max(11, tree.height * 0.034)

/** Chỗ đứng của cây thông (x giữa thân, y ở gốc), né cô gái và quyển sách trong video nền. */
export function treeBox(width: number, height: number): TreeBox {
  if (width < height * 0.9) return { x: width / 2, y: height * 0.485, height: Math.min(height * 0.37, width * 0.92) }
  const book = bookPoint(width, height)
  return { x: Math.min(width * 0.71, book.x + width * 0.15), y: height * 0.66, height: height * 0.56 }
}

export type TreeLight = {
  up: number
  angle: number
  radius: number
  delay: number
  size: number
  tint: 'white' | 'cream' | 'pink' | 'rose'
  bend: number
  twinkle: number
  /** Đèn dây quấn quanh cây, luôn được vẽ kể cả khi máy yếu phải bớt hạt. */
  garland: boolean
}

/** Bốn tầng lá, mỗi tầng xoè ra rồi thu lại. */
function treeRadius(up: number): number {
  const tier = Math.floor(up * 4)
  return (1 - tier * 0.21) * (1 - (up * 4 - tier) * 0.62) * 0.5 + 0.012
}

export function treeLights(count: number, garland = 78): TreeLight[] {
  const rand = seededRandom(9)
  const tints = ['white', 'pink', 'pink', 'rose', 'rose'] as const
  const leaves = Array.from({ length: count }, (): TreeLight => {
    let up = 1 - Math.sqrt(rand())
    while (rand() > 0.35 + treeRadius(up) * 1.3) up = 1 - Math.sqrt(rand())
    return {
      up,
      angle: rand() * Math.PI * 2,
      radius: treeRadius(up) * (0.72 + 0.28 * Math.sqrt(rand())),
      delay: rand() * 0.5 + up * 0.3,
      size: 0.75 + rand() ** 3 * 1.8,
      tint: tints[Math.floor(rand() * tints.length)],
      bend: (rand() - 0.5) * 0.9,
      twinkle: rand() * Math.PI * 2,
      garland: false,
    }
  })
  const lamps = Array.from({ length: garland }, (_, i): TreeLight => {
    const up = 0.03 + (i / garland) * 0.9
    return {
      up,
      angle: i * 0.42,
      radius: treeRadius(up) * 1.04,
      delay: 0.3 + up * 0.5,
      size: 3.1,
      tint: i % 3 ? 'cream' : 'white',
      bend: 0,
      twinkle: rand() * Math.PI * 2,
      garland: true,
    }
  })
  return [...leaves, ...lamps]
}
