import Loading from '@/src/components/Loading'
import Verifyotp from '@/src/components/verify'
import React, { Suspense } from 'react'

const Verifypage = () => {
  return (
    <Suspense fallback ={<Loading/>}>
      <Verifyotp />
    </Suspense>

      
  )
}

export default Verifypage