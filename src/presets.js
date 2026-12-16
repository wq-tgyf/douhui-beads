// Shared by the local prompt panel and the server. Only known presets are accepted.
export const redrawStyles = {
  portrait: {
    label: 'Q 版头像',
    detail: '突出表情与发型',
    side: 52,
    cap: 16,
    brief:
      '只画一人，保留参考人物的年龄、表情、头部角度、眼镜、发型和服装领口。以完整头发、脸和一小段肩膀为构图，头占画面主体。突出眼睛和主要五官，脸上只用两到三个肤色块。',
  },
  figure: {
    label: '全身小人',
    detail: '留住服饰与姿态',
    side: 52,
    cap: 20,
    brief:
      '只画一人，保持人物的年龄、表情、发型、服装主色、配饰与姿势，设计为可爱的二头身全身小人。头顶到鞋底均在画内。简化手指与鞋带，四肢与衣服的连接至少两格宽。',
  },
  duo: {
    label: '情侣合照',
    detail: '双人并肩构图',
    side: 104,
    cap: 24,
    brief:
      '严格保留参考照片中的两个人、左右位置、各自的表情、发型、眼镜与衣着配色。画两人肩膀相接的半身 Q 版合照，两个头部轮廓都清晰完整，不融合五官，不增加人物、道具或额外的亲密动作。',
  },
};
export function redrawPrompt(style) {
  const spec = redrawStyles[style];
  return [
    '根据提供的照片重新绘制一张用于真实拼豆制作的原创 Q 版像素插画。',
    spec.brief,
    '方形画布、透明背景，完整轮廓，四周留约 5% 的透明边距。仅保留人物和穿戴的服饰，不画地面、场景、阴影、外框、文字、水印、色号、网格、立体珠子或成品照片。',
    '设计要适合缩小至 ' +
      spec.side +
      ' × ' +
      spec.side +
      ' 格，使用约 ' +
      spec.cap +
      ' 种纯色。粗方形像素，深色统一外轮廓。避免渐变、细密发丝、噪点、抖动和复杂纹理。保留清晰的眼睛高光和嘴部特征。',
    '整个图案沿横竖方向连为一体。不要只靠对角线相连，避免漂浮发丝、孤立装饰和悬空色块。',
  ].join('\n');
}
