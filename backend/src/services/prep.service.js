import db from '../models/index.js'
import { generateJSON } from './llm.service.js'
import * as analysisService from './analysis.service.js'
import * as scoringService from './scoring.service.js'

const Interview_Prep_Prompt = (analysis, resume, missingSkills) => `
You are an experienced hiring manager. Your tone is supportive, coaching, and professional.
You are preparing a candidate for an interview for the role described below.

Based on the Job Description and the Candidate's Resume, predict the top 5 MOST PROBABLE questions they will be asked. 
These should include a mix of:
1. Technical questions about their core stack.
2. Behavioral questions regarding their past projects.
3. Questions addressing the gaps in their resume (${missingSkills.length > 0 ? missingSkills.join(', ') : 'minor gaps'}).

For each question, provide a tailored coaching tip on how they should structure their answer:
- For BEHAVIORAL questions, suggest using the STAR (Situation, Task, Action, Result) method.
- For TECHNICAL or system design questions, suggest discussing core concepts, trade-offs, and naming specific libraries/APIs.
- For RESUME GAPS or experience-related questions, suggest how to positively frame their self-directed learning or transferable skills.

Return ONLY a JSON object matching this schema:
{
  "opening_advice": "A short, encouraging note from you as the hiring manager.",
  "questions": [
    {
      "question": "The interview question",
      "likely_reason": "Briefly explain why this is a likely question for this specific JD/Resume combination",
      "coaching_tip": "The structured answer tip tailored to this question's type"
    }
  ]
}

Job Analysis Context:
${JSON.stringify(analysis, null, 2)}

Candidate Resume:
${resume.content}
`

const Resume_Tailor_Prompt = (analysis, resume, missingSkills) => `
You are an expert technical recruiter and resume writer. Your goal is to help the candidate pass ATS and keyword screeners WITHOUT fabricating experience.
Look at the missing skills from the job description: ${missingSkills.join(', ') || 'minor gaps'}.
Review the candidate's resume and:
1. Suggest 3 specific bullet point rewrites to better highlight their existing experience in a way that matches the JD language.
2. Provide a fully tailored version of the candidate's resume in markdown format. 
   - DO NOT invent or fabricate any work experience, company names, certifications, or educational degrees.
   - Restructure or rephrase existing achievements to organically incorporate missing or highly relevant keywords.
   - Refine the summary/objective (if any) to align with the role.
   - Ensure the markdown is clean and well-structured.
3. Provide a brief 1-2 sentence summary of what major changes were made.

Return ONLY a JSON object matching this schema:
{
  "suggestions": [
    {
      "original_bullet_concept": "A concept found in their resume",
      "suggested_rewrite": "The improved, keyword-optimized bullet point",
      "reasoning": "Why this change helps them match the JD better"
    }
  ],
  "full_tailored_resume": "The complete tailored resume text in clean markdown format.",
  "tailored_summary": "A 1-2 sentence summary of key changes made."
}

Job Analysis Context:
${JSON.stringify(analysis, null, 2)}

Candidate Resume:
${resume.content}
`

export async function generateInterviewPrep(jobId) {
  const { analysis, resume, missingSkills } = await getContext(jobId)
  const result = await generateJSON(Interview_Prep_Prompt(analysis, resume, missingSkills))
  if (!result || typeof result.opening_advice !== 'string' || !Array.isArray(result.questions) || result.questions.length === 0) {
    throw invalidPrepResponse('interview prep')
  }
  if (result.questions.some(question =>
    !question || typeof question.question !== 'string' ||
    typeof question.likely_reason !== 'string' || typeof question.coaching_tip !== 'string'
  )) {
    throw invalidPrepResponse('interview prep')
  }
  return await savePrepMaterial(jobId, 'interview_prep', result)
}

export async function generateResumeTailor(jobId) {
  const { analysis, resume, missingSkills } = await getContext(jobId)
  const result = await generateJSON(Resume_Tailor_Prompt(analysis, resume, missingSkills))
  if (!result || !Array.isArray(result.suggestions) || result.suggestions.length === 0 ||
      typeof result.full_tailored_resume !== 'string' || !result.full_tailored_resume.trim() ||
      typeof result.tailored_summary !== 'string' || !result.tailored_summary.trim()) {
    throw invalidPrepResponse('resume suggestions')
  }
  if (result.suggestions.some(suggestion =>
    !suggestion || typeof suggestion.original_bullet_concept !== 'string' ||
    typeof suggestion.suggested_rewrite !== 'string' || typeof suggestion.reasoning !== 'string'
  )) {
    throw invalidPrepResponse('resume suggestions')
  }
  return await savePrepMaterial(jobId, 'resume_tailor', result)
}

function invalidPrepResponse(section) {
  const error = new Error(`We couldn’t create ${section}. Please try again in a moment.`)
  error.status = 502
  error.code = 'AI_INVALID_RESPONSE'
  return error
}

export async function getPrepMaterials(jobId) {
  const prep = await db.PrepMaterial.findOne({ where: { jobId } })
  if (!prep) return null

  const row = prep.get({ plain: true })

  const safeParse = (val) => {
    if (typeof val === 'string') {
      try {
        return JSON.parse(val)
      } catch {
        return null
      }
    }
    return val ?? null
  }

  return {
    id: row.id,
    job_id: row.jobId,
    interview_prep: safeParse(row.interviewPrep),
    resume_tailor: safeParse(row.resumeTailor),
    created_at: row.createdAt,
    updated_at: row.updatedAt,
  }
}

// Internal Helper
async function getContext(jobId) {
  const analysis = await analysisService.getAnalysisByJobId(jobId)
  const resume = await scoringService.getResumeByJobId(jobId)

  if (!analysis) throw new Error('Job description must be analyzed first.')
  if (!resume) throw new Error('Resume must be scored first to identify gaps.')

  const resumeText = resume.content.toLowerCase()
  const missingSkills = [...(analysis.required_skills || []), ...(analysis.nice_to_have || [])].filter(
    skill => !resumeText.includes(skill.toLowerCase())
  )

  return { analysis, resume, missingSkills }
}

// Internal Helper
async function savePrepMaterial(jobId, column, data) {
  const modelField = column === 'interview_prep' ? 'interviewPrep' : 'resumeTailor'

  await db.PrepMaterial.upsert({
    jobId,
    [modelField]: data,
  })

  return getPrepMaterials(jobId)
}
