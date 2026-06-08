import OpenAI from 'openai'
import type { LevelLabel } from '../types'

const DEEPSEEK_BASE = 'https://api.deepseek.com'

function createClient(apiKey: string): OpenAI {
  return new OpenAI({ apiKey, baseURL: DEEPSEEK_BASE, dangerouslyAllowBrowser: true })
}

interface GenerateQuestionInput {
  topicName: string
  category: string
  level: number
  levelLabel: LevelLabel
  existingQuestions: string[]
}

export async function generateQuestion(
  apiKey: string,
  input: GenerateQuestionInput,
): Promise<string> {
  const client = createClient(apiKey)
  const levelGuide: Record<number, string> = {
    1: '知道层：考察基本概念的定义、识别和回忆。',
    2: '理解层：考察对概念的解释、举例、分类和总结能力。',
    3: '应用层：考察将知识用于新场景、解决具体问题的能力。',
    4: '分析层：考察拆解复杂问题、识别关联和因果的能力。',
    5: '创造层：考察综合多领域知识、提出新方案或批判性评价的能力。',
  }

  const existing = input.existingQuestions.length
    ? `\n已有题目（不要重复）：\n${input.existingQuestions.map((q, i) => `${i + 1}. ${q}`).join('\n')}`
    : ''

  const res = await client.chat.completions.create({
    model: 'deepseek-chat',
    messages: [
      {
        role: 'system',
        content:
          `你是一个学习检测系统的出题专家。用户正在学习"${input.topicName}"（分类：${input.category}）。` +
          `请为 Bloom 认知层次第 ${input.level} 级（${input.levelLabel}）生成一道场景应用题。` +
          `${levelGuide[input.level] || ''}` +
          `要求：题目应该是开放式的场景题，引导用户进行深度思考和应用，而不是简单的选择题或填空题。` +
          `直接输出题目内容，不要加前缀标签。`,
      },
      { role: 'user', content: `为"${input.topicName}"的第${input.level}级（${input.levelLabel}）生成一道场景题。${existing}` },
    ],
    temperature: 0.8,
    max_tokens: 800,
  })

  return res.choices[0]?.message?.content || '（生成失败，请重试）'
}

interface ScoreAnswerInput {
  topicName: string
  level: number
  levelLabel: LevelLabel
  question: string
  userAnswer: string
}

export async function scoreAnswer(apiKey: string, input: ScoreAnswerInput): Promise<{
  score: number
  feedback: string
}> {
  const client = createClient(apiKey)
  const res = await client.chat.completions.create({
    model: 'deepseek-chat',
    messages: [
      {
        role: 'system',
        content:
          `你是一个学习检测系统的评分专家。用户正在学习"${input.topicName}"，` +
          `当前在第 ${input.level} 级（${input.levelLabel}）。` +
          `请根据用户对场景题的回答，给出 1-5 分的评分和具体反馈。` +
          `评分标准：1=完全错误或未回答，2=部分理解但严重不足，3=基本合格但深度不够，` +
          `4=理解深入回答较好，5=完全掌握并展现该等级应有的能力。` +
          `返回格式：{"score": 数字, "feedback": "反馈内容"}` +
          `只返回 JSON，不要有其他内容。`,
      },
      {
        role: 'user',
        content: `题目：${input.question}\n\n用户回答：${input.userAnswer}\n\n请评分并给出反馈。`,
      },
    ],
    temperature: 0.3,
    max_tokens: 600,
  })

  const raw = res.choices[0]?.message?.content || '{"score":0,"feedback":"评分失败"}'
  try {
    const parsed = JSON.parse(raw)
    return { score: Math.max(1, Math.min(5, Number(parsed.score) || 3)), feedback: parsed.feedback || raw }
  } catch {
    return { score: 3, feedback: raw }
  }
}
