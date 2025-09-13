package com.aistylist.aistylist.jpa.models;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name="users")
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Data
public class UserJpa {
    @Id
    @GeneratedValue(strategy=GenerationType.IDENTITY)
    private long id;


    @Column(name="username", nullable=false, unique = true)
    private String username;

    @Column(name="email", nullable=false,unique=true)
    private String email;
    @Column(name="hashed_password", nullable=false)
    private String hashedPassword;
    @Column(name="is_active", nullable=false)
    private boolean isActive;

    @Column(name="created_at", nullable=false)
    private long createdAt;

    @Column(name="updated_at", nullable=false)
    private long updatedAt;




    @PrePersist
    protected void onCreate(){
        long now = System.currentTimeMillis();
        createdAt = now;
        updatedAt = now;
    }


    @PreUpdate
    protected void onUpdate(){
        long now = System.currentTimeMillis();
        updatedAt = now;
    }

    
}
