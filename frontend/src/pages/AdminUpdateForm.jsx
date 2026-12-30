import { useEffect, useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { NavLink, useNavigate, useParams } from 'react-router';
import axiosClient from '../utils/axiosClient';

const LANGUAGES = ['C++', 'Java', 'JavaScript'];

const updateSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().min(1, 'Description is required'),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  tags: z.enum(['array', 'linkedlist', 'graph', 'dp']),
  visibleTestCases: z.array(
    z.object({
      input: z.string().min(1, 'Input is required'),
      output: z.string().min(1, 'Output is required'),
      explanation: z.string().min(1, 'Explanation is required')
    })
  ).min(1, 'At least one visible test case required'),
  hiddenTestCases: z.array(
    z.object({
      input: z.string().min(1, 'Input is required'),
      output: z.string().min(1, 'Output is required')
    })
  ).min(1, 'At least one hidden test case required'),
  startCode: z.array(
    z.object({
      language: z.enum(['C++', 'Java', 'JavaScript']),
      initialCode: z.string().min(1, 'Initial code is required')
    })
  ).length(3, 'All three languages required'),
  referenceSolution: z.array(
    z.object({
      language: z.enum(['C++', 'Java', 'JavaScript']),
      completeCode: z.string()
    })
  ).length(3)
});

function AdminUpdateForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState(null);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm({
    resolver: zodResolver(updateSchema),
    defaultValues: {
      title: '',
      description: '',
      difficulty: 'easy',
      tags: 'array',
      visibleTestCases: [{ input: '', output: '', explanation: '' }],
      hiddenTestCases: [{ input: '', output: '' }],
      startCode: LANGUAGES.map((language) => ({ language, initialCode: '' })),
      referenceSolution: LANGUAGES.map((language) => ({ language, completeCode: '' }))
    }
  });

  const {
    fields: visibleFields,
    append: appendVisible,
    remove: removeVisible
  } = useFieldArray({ control, name: 'visibleTestCases' });

  const {
    fields: hiddenFields,
    append: appendHidden,
    remove: removeHidden
  } = useFieldArray({ control, name: 'hiddenTestCases' });

  useEffect(() => {
    const fetchProblem = async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const { data } = await axiosClient.get(`/problem/problemById/${id}`);

        const startCodeByLang = (data.startCode || []).reduce((acc, item) => {
          acc[item.language?.toLowerCase()] = item.initialCode || '';
          return acc;
        }, {});

        const refs = data.referenceSolution || data.referenceSolutin || [];
        const refByLang = refs.reduce((acc, item) => {
          acc[item.language?.toLowerCase()] = item.completeCode || '';
          return acc;
        }, {});

        reset({
          title: data.title || '',
          description: data.description || '',
          difficulty: data.difficulty?.toLowerCase() || 'easy',
          tags: data.tags?.toLowerCase() || 'array',
          visibleTestCases: (data.visibleTestCases || []).map((tc) => ({
            input: tc.input || '',
            output: tc.output || '',
            explanation: tc.explanation ?? tc.explaination ?? ''
          })),
          hiddenTestCases: (data.hiddenTestCases || []).map((tc) => ({
            input: tc.input || '',
            output: tc.output || ''
          })),
          startCode: LANGUAGES.map((language) => ({
            language,
            initialCode: startCodeByLang[language.toLowerCase()] || ''
          })),
          referenceSolution: LANGUAGES.map((language) => ({
            language,
            completeCode: refByLang[language.toLowerCase()] || ''
          }))
        });
      } catch (err) {
        setLoadError(err.response?.data?.message || err.response?.data || 'Failed to load problem');
      } finally {
        setLoading(false);
      }
    };

    fetchProblem();
  }, [id, reset]);

  const onSubmit = async (data) => {
    setSaving(true);
    try {
      const payload = {
        ...data,
        visibleTestCases: data.visibleTestCases.map((tc) => ({
          input: tc.input,
          output: tc.output,
          explaination: tc.explanation
        })),
        referenceSolution: data.referenceSolution.filter((r) => r.completeCode.trim().length > 0)
      };

      await axiosClient.put(`/problem/update/${id}`, payload);
      alert('Problem updated successfully!');
      navigate('/admin/update');
    } catch (error) {
      alert(`Error: ${error.response?.data?.message || error.response?.data || error.message}`);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-base-200">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen bg-base-200 p-6">
        <div className="max-w-xl mx-auto card bg-base-100 shadow-xl p-6 text-center space-y-4">
          <div className="alert alert-error">
            <span>{typeof loadError === 'string' ? loadError : 'Failed to load problem'}</span>
          </div>
          <NavLink to="/admin/update" className="btn btn-primary">Back to Update List</NavLink>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-base-200">
      <div className="navbar bg-base-100 shadow-lg px-4">
        <div className="flex-1">
          <NavLink to="/admin" className="btn btn-ghost text-xl">Admin Panel</NavLink>
        </div>
        <div className="flex-none gap-2">
          <NavLink to="/admin/update" className="btn btn-ghost btn-sm">Back to List</NavLink>
          <NavLink to="/admin" className="btn btn-ghost btn-sm">Admin Home</NavLink>
        </div>
      </div>

      <div className="container mx-auto p-6">
        <h1 className="text-3xl font-bold mb-6">Edit Problem</h1>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Basic Information */}
          <div className="card bg-base-100 shadow-lg p-6">
            <h2 className="text-xl font-semibold mb-4">Basic Information</h2>
            <div className="space-y-4">
              <div className="form-control">
                <label className="label">
                  <span className="label-text">Title</span>
                </label>
                <input
                  {...register('title')}
                  className={`input input-bordered w-full ${errors.title ? 'input-error' : ''}`}
                />
                {errors.title && (
                  <span className="text-error text-sm">{errors.title.message}</span>
                )}
              </div>

              <div className="form-control">
                <label className="label">
                  <span className="label-text">Description</span>
                </label>
                <textarea
                  {...register('description')}
                  className={`textarea textarea-bordered h-32 w-full ${errors.description ? 'textarea-error' : ''}`}
                />
                {errors.description && (
                  <span className="text-error text-sm">{errors.description.message}</span>
                )}
              </div>

              <div className="flex gap-4">
                <div className="form-control w-1/2">
                  <label className="label">
                    <span className="label-text">Difficulty</span>
                  </label>
                  <select
                    {...register('difficulty')}
                    className={`select select-bordered w-full ${errors.difficulty ? 'select-error' : ''}`}
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>

                <div className="form-control w-1/2">
                  <label className="label">
                    <span className="label-text">Tag</span>
                  </label>
                  <select
                    {...register('tags')}
                    className={`select select-bordered w-full ${errors.tags ? 'select-error' : ''}`}
                  >
                    <option value="array">Array</option>
                    <option value="linkedlist">Linked List</option>
                    <option value="graph">Graph</option>
                    <option value="dp">DP</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Test Cases */}
          <div className="card bg-base-100 shadow-lg p-6">
            <h2 className="text-xl font-semibold mb-4">Test Cases</h2>

            {/* Visible Test Cases */}
            <div className="space-y-4 mb-6">
              <div className="flex justify-between items-center">
                <h3 className="font-medium">Visible Test Cases</h3>
                <button
                  type="button"
                  onClick={() => appendVisible({ input: '', output: '', explanation: '' })}
                  className="btn btn-sm btn-primary"
                >
                  Add Visible Case
                </button>
              </div>
              {errors.visibleTestCases?.message && (
                <span className="text-error text-sm">{errors.visibleTestCases.message}</span>
              )}

              {visibleFields.map((field, index) => (
                <div key={field.id} className="border p-4 rounded-lg space-y-2">
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => removeVisible(index)}
                      className="btn btn-xs btn-error"
                    >
                      Remove
                    </button>
                  </div>
                  <input
                    {...register(`visibleTestCases.${index}.input`)}
                    placeholder="Input"
                    className="input input-bordered w-full"
                  />
                  <input
                    {...register(`visibleTestCases.${index}.output`)}
                    placeholder="Output"
                    className="input input-bordered w-full"
                  />
                  <textarea
                    {...register(`visibleTestCases.${index}.explanation`)}
                    placeholder="Explanation"
                    className="textarea textarea-bordered w-full"
                  />
                </div>
              ))}
            </div>

            {/* Hidden Test Cases */}
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="font-medium">Hidden Test Cases</h3>
                <button
                  type="button"
                  onClick={() => appendHidden({ input: '', output: '' })}
                  className="btn btn-sm btn-primary"
                >
                  Add Hidden Case
                </button>
              </div>
              {errors.hiddenTestCases?.message && (
                <span className="text-error text-sm">{errors.hiddenTestCases.message}</span>
              )}

              {hiddenFields.map((field, index) => (
                <div key={field.id} className="border p-4 rounded-lg space-y-2">
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => removeHidden(index)}
                      className="btn btn-xs btn-error"
                    >
                      Remove
                    </button>
                  </div>
                  <input
                    {...register(`hiddenTestCases.${index}.input`)}
                    placeholder="Input"
                    className="input input-bordered w-full"
                  />
                  <input
                    {...register(`hiddenTestCases.${index}.output`)}
                    placeholder="Output"
                    className="input input-bordered w-full"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Code Templates */}
          <div className="card bg-base-100 shadow-lg p-6">
            <h2 className="text-xl font-semibold mb-4">Code Templates</h2>

            <div className="space-y-6">
              {LANGUAGES.map((lang, index) => (
                <div key={lang} className="space-y-2">
                  <h3 className="font-medium">{lang}</h3>

                  <div className="form-control">
                    <label className="label">
                      <span className="label-text">Initial Code</span>
                    </label>
                    <pre className="bg-base-300 p-4 rounded-lg">
                      <textarea
                        {...register(`startCode.${index}.initialCode`)}
                        className="w-full bg-transparent font-mono"
                        rows={6}
                      />
                    </pre>
                  </div>

                  <div className="form-control">
                    <label className="label">
                      <span className="label-text">Reference Solution (optional)</span>
                    </label>
                    <pre className="bg-base-300 p-4 rounded-lg">
                      <textarea
                        {...register(`referenceSolution.${index}.completeCode`)}
                        className="w-full bg-transparent font-mono"
                        rows={6}
                      />
                    </pre>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button type="submit" className="btn btn-warning w-full" disabled={saving}>
            {saving ? 'Updating...' : 'Update Problem'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default AdminUpdateForm;
