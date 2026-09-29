import React, { useEffect, useRef, useState } from 'react'

import {
  LuCamera,
  LuPhone,
  LuCalendar,
  LuSquarePen
} from "react-icons/lu"; 
               
import { HiOutlineEnvelope } from "react-icons/hi2";
import { CiLocationOn } from "react-icons/ci";
import axios from "axios";

const UserProfile = () => {

  const defaultUser = {
    fullName: "Sarah Johnson",
    role: "Client",
    email: "sarah.johnson@email.com",
    city: "Lekki",
    state: "Lagos",
    country: "Nigeria",
    phone: "+234 803 456 7890",
    profilePic:
      "https://res.cloudinary.com/dqtyrjpeh/image/upload/v1774203306/Primitive.span_2_bssqdu.png",
    createdAt: null
  };

  const [user, setUser] = useState(null);
const [loading, setLoading] = useState(true);

const [showEditModal, setShowEditModal] = useState(false);

const [editForm, setEditForm] = useState({
  phone: "",
});

const fileInputRef = useRef(null);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);

        const token = localStorage.getItem("token");

        if (!token) {
          setUser(defaultUser);
          return;
        }

        const res = await axios.get(
          "https://skillzonet-backend-auth-v1.onrender.com/api/userAuth/get-profile",
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        const apiUser = res.data?.user ?? res.data ?? {};

        setUser({
          fullName: apiUser?.fullName || defaultUser.fullName,
          role: apiUser?.role || defaultUser.role,
          email: apiUser?.email || defaultUser.email,
          city: apiUser?.city || defaultUser.city,
          state: apiUser?.state || defaultUser.state,
          country: apiUser?.country || defaultUser.country,
          phone: apiUser?.phone || defaultUser.phone,
          profilePic: apiUser?.profilePic || defaultUser.profilePic,
          createdAt: apiUser?.createdAt || null
        });

      } catch (err) {
        setUser(defaultUser);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const handleCameraClick = () => {
    fileInputRef.current?.click();
  };

  const joinedDate = user?.createdAt ? new Date(user.createdAt) : null;

  const joinedMonth = joinedDate && !isNaN(joinedDate)
    ? joinedDate.toLocaleString("default", { month: "long" })
    : null;

  const joinedYear = joinedDate && !isNaN(joinedDate)
    ? joinedDate.getFullYear()
    : null;

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const token = localStorage.getItem("token");

      const formData = new FormData();
      formData.append("file", file);

      const res = await axios.post(
        "https://skillzonet-backend-auth-v1.onrender.com/api/userAuth/profile-picture",
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data"
          }
        }
      );

      const newImage =
        res.data?.profilePic || res.data?.user?.profilePic;

      if (newImage) {
        setUser(prev => ({
          ...prev,
          profilePic: newImage
        }));
      }

    } catch (err) {
      console.log(err);
    }
  };

  // ===================== UPDATE PROFILE =====================
const handleUpdate = async () => {
  try {
    const token = localStorage.getItem("token");

    const res = await axios.put(
      "https://skillzonet-backend-auth-v1.onrender.com/api/userAuth/profile",
      {
        phone: editForm.phone,
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    console.log("PROFILE UPDATED:", res.data);

    // Update UI immediately
    setUser((prev) => ({
      ...prev,
      phone: editForm.phone,
    }));

    setShowEditModal(false);

  } catch (err) {
    console.log(
      "PROFILE UPDATE ERROR:",
      err.response?.data || err.message
    );
  }
};


  return (
    <div className="h-[calc(100vh-85px)] bg-white mt-[85px] px-4 rounded-[20px] p-[24px] ml-[100px]">

      {/* TOP SECTION */}
      <div className='left and middle border h-[361px] p-[24px] rounded-[14px] w-[855px]'>

        <div className="topBox flex gap-[20px] h-[210px] border-b">

          <div className='left flex gap-[15px]'>

            <div className="relative w-[128px] h-[128px]">

              {/* IMAGE FIX (NO FLASH) */}
              {loading ? (
                <div className="w-[128px] h-[128px] rounded-full bg-gray-200 animate-pulse" />
              ) : (
                <img
                  src={user?.profilePic}
                  className="w-[128px] h-[128px] rounded-[64px]"
                  alt=""
                />
              )}

              <div
                onClick={handleCameraClick}
                className="absolute bottom-0 right-0 bg-black text-white w-[40px] h-[40px] rounded-[20px] flex items-center justify-center cursor-pointer"
              >
                <LuCamera />
              </div>

              <input
                type="file"
                ref={fileInputRef}
                accept="image/*"
                style={{ display: "none" }}
                onChange={handleFileChange}
              />

            </div>

            <div>
              <p className='text-[24px] font-semibold text-textColor mt-[5px]'>
                {user?.fullName}
              </p>

              <p className='text-[14px] font-normal text-textGray mt-[5px]'>
                {user?.role}
              </p>

              <div className='flex items-center gap-[10px] mt-[10px]'>
                <HiOutlineEnvelope />
                <p>{user?.email}</p>
              </div>


   <div className="flex gap-[20px]">
                  <div className='flex items-center gap-[10px] mt-[10px] w-[250px]'>
                <LuPhone />
                <p className='text-[14px]'>{user?.phone}</p>
              </div>

              <div>
                <div className='flex items-center gap-[10px] mt-[15px] w-[250px]'>
                  <LuCalendar />
                  <p>Joined {joinedMonth || "June"}</p>
                </div>

                <p className='ml-[30px]'>
                  {joinedYear || "2024"}
                </p>
                </div>
              </div>
            </div>


          </div>

          <div className="rightTop flex justify-between w-[350px]">


          <button
  onClick={() => {
    setEditForm({
      phone: user?.phone || "",
    });

    setShowEditModal(true);
  }}
  className='flex items-center justify-center gap-[10px] w-[127px] h-[36px] rounded-[8px] bg-black text-white'
>
  <LuSquarePen />
  <p>Edit Profile</p>
</button>

          </div>

        </div>

        {/* SECOND SECTION */}
        <div className="secondDown flex gap-[16px] mt-[50px]">

          <div className="box1 w-[187px] flex flex-col items-center">
            <p className='text-[24px] font-semibold text-textColor'>12</p>
            <p className='text-[14px] font-normal text-textGray'>Total Bookings</p>
          </div>

          <div className="box2 w-[187px] flex flex-col items-center">
            <p className='text-[24px] font-semibold text-textColor'>5</p>
            <p className='text-[14px] font-normal text-textGray'>Saved Artisans</p>
          </div>

          <div className="box1 w-[187px] flex flex-col items-center">
            <p className='text-[24px] font-semibold text-textColor'>₦<span>245,000</span></p>
            <p className='text-[14px] font-normal text-textGray'>Total Spent</p>
          </div>

          <div className="box1 w-[187px] flex flex-col items-center">
            <p className='text-[24px] font-semibold text-textColor'>8</p>
            <p className='text-[14px] font-normal text-textGray'>Reviews Given</p>
          </div>

        </div>

      </div>


{showEditModal && (
  <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">

    <div className="bg-white w-[500px] rounded-[14px] p-6">

      <h2 className="text-[20px] font-semibold mb-6">
        Edit Profile
      </h2>

      <div className="flex flex-col gap-5">

        <div>
          <label className="block mb-2">
            Phone Number
          </label>

          <input
            type="text"
            value={editForm.phone}
            onChange={(e) =>
              setEditForm({
                ...editForm,
                phone: e.target.value,
              })
            }
            className="w-full h-[42px] border rounded-lg px-3"
          />
        </div>

        <div className="flex justify-end gap-3">

          <button
            onClick={() => setShowEditModal(false)}
            className="border px-5 py-2 rounded-lg"
          >
            Cancel
          </button>

          <button
            onClick={handleUpdate}
            className="bg-black text-white px-5 py-2 rounded-lg"
          >
            Save
          </button>

        </div>

      </div>

    </div>

  </div>
)}
    </div>
  );
};

export default UserProfile;