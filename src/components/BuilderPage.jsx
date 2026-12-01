'use client';

import dynamic from 'next/dynamic';
import { useParams } from 'next/navigation';
import { SkeletonFrame, Bone } from '../shared/ui/skeletons';

// the builder measures the screen and uses drag and drop, so it renders in the browser only
const FormBuilder = dynamic(() => import('../features/formBuilder/FormBuilder'), {
  ssr: false,
  loading: () => <SkeletonFrame label="Loading form builder"><Bone h={48} /></SkeletonFrame>,
});

export default function BuilderPage({ isUpdate }) {
  const { id } = useParams();
  return <FormBuilder isUpdate={isUpdate} id={isUpdate ? id : undefined} />;
}